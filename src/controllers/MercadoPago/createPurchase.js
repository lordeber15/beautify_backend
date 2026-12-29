const { randomUUID } = require("crypto");
const { Product, Purchase, Service, Profesional } = require("../../db");
const mercadoPago = require("./client");
const { frontUrls } = require("../../utils/frontUrl");

const badRequest = (message) => Object.assign(new Error(message), { status: 400 });
const round = (number) => Math.round(number * 100) / 100;

//* crea la preferencia de pago y guarda lo que habrá que registrar cuando se pague
const createPurchase = async ({ client, items, feedback, ...data }) => {
  const amount = round(
    items.reduce((total, item) => total + item.unit_price * item.quantity, 0)
  );
  if (!(amount > 0)) throw badRequest("Total amount must be higher than 0");

  const reference = randomUUID();
  const url = `${process.env.BACK_ROUTE}/mercadopago/${feedback}`;
  const preference = await mercadoPago.createPreference({
    external_reference: reference,
    items,
    back_urls: { success: url, failure: url, pending: url },
    auto_return: "approved",
  });
  await Purchase.create({
    ...data,
    reference,
    amount,
    preferenceId: preference.id,
    clientId: client.id,
    clientMail: client.email,
    returnUrl: frontUrls()[0],
  });
  return preference.id;
};

//* del navegador sólo se aceptan ids y cantidades: los precios salen de la base
const createCartPurchase = async (client, cart) => {
  if (!Array.isArray(cart) || !cart.length || cart.length > 100)
    throw badRequest("Cart must have at least one product");

  const items = [];
  const details = [];
  let balance = 0;
  for (const element of cart) {
    const id = Number(element?.id);
    //* el id 0 representa el saldo del cliente (negativo = a favor)
    if (id === 0) {
      balance = client.balance || 0;
      continue;
    }
    const quantity = Number(element?.quantity);
    if (!Number.isInteger(id) || !Number.isInteger(quantity) || quantity < 1)
      throw badRequest("Invalid product or quantity");
    if (details.some((detail) => detail.productId === id))
      throw badRequest("Repeated product");

    const product = await Product.findByPk(id);
    if (!product || !product.state || product.stock < quantity)
      throw badRequest("Some product wasn't found or has not enough stock");

    const price = round(product.price - (product.discount || 0));
    items.push({ id: String(id), title: product.name, quantity, unit_price: price });
    details.push({ productId: id, count: quantity, price });
  }
  if (balance)
    items.push({ id: "0", title: "Balance", quantity: 1, unit_price: round(balance) });

  return createPurchase({ client, items, details, balance, feedback: "feedback" });
};

const createServicePurchase = async (client, { serviceId, date, hour } = {}) => {
  if (!Number.isInteger(Number(serviceId))) throw badRequest("Invalid service");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{1,2}:\d{2}(:\d{2})?$/.test(hour))
    throw badRequest("Invalid date or hour");

  const service = await Service.findByPk(Number(serviceId));
  const professional = service && (await Profesional.findByPk(service.ProfesionalId));
  if (!professional) throw badRequest("Service not found");

  return createPurchase({
    client,
    items: [
      {
        id: String(service.id),
        title: service.name,
        quantity: 1,
        unit_price: Number(service.price),
      },
    ],
    appointmentData: {
      serviceId: service.id,
      profesionalId: professional.id,
      date,
      hour,
    },
    feedback: "feedbackService",
  });
};

module.exports = { createCartPurchase, createServicePurchase };

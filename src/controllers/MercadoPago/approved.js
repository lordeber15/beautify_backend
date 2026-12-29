const { conn, Purchase, Client } = require("../../db");
const mercadoPago = require("./client");
const postNewShop = require("../Shops/postNewShop");
const { createAppointment } = require("../Appointments/postAppointmentByClient");
const sendMailByShop = require("../../config-email/sendMailByShop");

//* Consulta el pago a MercadoPago (la URL de vuelta se puede falsificar) y registra la
//* compra o la cita una sola vez. Devuelve "approved", "rejected" o "processed".
const registerPayment = async (paymentId) => {
  if (!/^\d+$/.test(paymentId || "")) return "rejected";

  const payment = await mercadoPago.getPayment(paymentId);
  if (payment.status !== "approved" || !payment.external_reference) return "rejected";

  const result = await conn.transaction(async (transaction) => {
    const purchase = await Purchase.findOne({
      where: { reference: payment.external_reference },
      lock: true,
      transaction,
    });
    if (!purchase) return { status: "processed" };
    if (Number(payment.transaction_amount) < purchase.amount - 0.01)
      return { status: "rejected" };

    const client = await Client.findByPk(purchase.clientId, { lock: true, transaction });
    let shop;
    let appointment;
    if (purchase.appointmentData) {
      appointment = { ...purchase.appointmentData, clientId: client.id };
    } else {
      shop = await postNewShop(
        {
          amount: purchase.amount,
          discount: 0,
          clientId: client.id,
          details: purchase.details,
        },
        transaction
      );
      if (purchase.balance)
        await client.update(
          { balance: (client.balance || 0) - purchase.balance },
          { transaction }
        );
    }
    if (appointment)
      await createAppointment(
        appointment.profesionalId,
        appointment.clientId,
        appointment.serviceId,
        appointment.date,
        appointment.hour,
        true,
        transaction
      );
    await purchase.destroy({ transaction });
    return { status: "approved", shop, client };
  });

  if (result.shop)
    await sendMailByShop(result.client.fullName, result.shop, result.client.email);
  return result.status;
};

module.exports = registerPayment;

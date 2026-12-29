const { MercadoPagoConfig, Payment, Preference } = require("mercadopago");

const config = new MercadoPagoConfig({
  accessToken: process.env.ACESS_TOKEN || "",
  options: { timeout: 10000 },
});

module.exports = {
  createPreference: (body) => new Preference(config).create({ body }),
  getPayment: (id) => new Payment(config).get({ id }),
};

const { Router } = require("express");
const registerPayment = require("../controllers/MercadoPago/approved");
const {
  createCartPurchase,
  createServicePurchase,
} = require("../controllers/MercadoPago/createPurchase");
const { frontUrls } = require("../utils/frontUrl");

const router = Router();

//* el body es [producto, producto..., email]; el email se ignora: manda el del token
router.post("/create_preference", async (req, res) => {
  const cart = Array.isArray(req.body)
    ? req.body.filter((element) => typeof element === "object")
    : [];
  res.json({ id: await createCartPurchase(req.user.client, cart) });
});

//* el body es [servicio, cita, email]
router.post("/service_preference", async (req, res) => {
  const appointment = Array.isArray(req.body) ? req.body[1] : undefined;
  res.json({ id: await createServicePurchase(req.user.client, appointment || {}) });
});

const feedback = async (req, res) => {
  const pages = {
    approved: "purchaseSuccess",
    processed: "userHistory",
    rejected: "purchaseError",
  };
  let status = "rejected";
  try {
    status = await registerPayment(req.query.payment_id || req.query.collection_id);
  } catch (error) {
    console.error("Payment feedback:", error.message);
  }
  res.redirect(`${frontUrls()[0]}/#/${pages[status]}`);
};
router.get("/feedback", feedback);
router.get("/feedbackService", feedback);

module.exports = router;

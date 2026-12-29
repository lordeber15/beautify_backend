//* FRONT_URL admite varias URLs separadas por comas; la primera recibe la vuelta del pago
const frontUrls = () =>
  (process.env.FRONT_URL || "http://localhost:8085,http://localhost:5173")
    .split(",")
    .map((url) => url.trim().replace(/\/+$/, ""))
    .filter(Boolean);

module.exports = { frontUrls };

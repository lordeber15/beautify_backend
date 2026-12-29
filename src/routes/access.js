const { Router } = require("express");
const { Appointment, Comment, Shop } = require("../db");
const { authenticate, deny, admin, client, owner } = require("../auth");

//* Permisos de toda la API. Cada ruta permitida sale de este router con next("router").
//* Lo que no está en la lista exige ser administrador.
const access = Router();
const allow = (req, res, next) => next("router");

const paramClient = owner((req) => req.params.clientId);
const bodyClient = owner((req) => req.body?.clientId);
const ownerOf = (Model) =>
  owner(async (req) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) return null;
    return (await Model.findByPk(id))?.ClientId;
  });

//* públicas
access.get("/products", allow);
access.get("/products/:id", allow);
access.get("/categories", allow);
access.get("/services", allow);
access.get("/services/:id", allow);
access.get("/profesionals", allow);
access.get("/profesionals/:id", allow);
access.get("/developers", allow);
access.get("/comments/products/:productId", allow);
access.get("/appointments/service/:serviceId/date/:date", allow);
//* MercadoPago redirige aquí al navegador, sin token; el pago se consulta a su API
access.get("/mercadopago/feedback", allow);
access.get("/mercadopago/feedbackService", allow);

//* usuario logueado: un baneado puede leer su perfil para saber que lo está
access.post("/client/findOrCreate", authenticate, allow);
access.get("/client/:email", authenticate, (req, res, next) =>
  req.user.isAdmin || req.params.email.toLowerCase() === req.user.email
    ? next("router")
    : deny(res, 403, "Not allowed")
);
access.post("/mercadopago/create_preference", ...client, allow);
access.post("/mercadopago/service_preference", ...client, allow);

//* dueño del recurso o administrador
access.put("/client/:clientId", ...paramClient, allow);
access.get("/shops/shopsByClient/:clientId", ...paramClient, allow);
access.delete("/shops/:id", ...ownerOf(Shop), allow);
access.get("/appointments/client/:clientId", ...paramClient, allow);
access.post("/appointments", ...bodyClient, allow);
access.delete("/appointments/:id", ...ownerOf(Appointment), allow);
access.get("/comments/client/:clientId", ...paramClient, allow);
access.post("/comments/products/:productId/:clientId", ...paramClient, allow);
access.post("/comments/services/:serviceId/:clientId", ...paramClient, allow);
access.put("/comments/:id", ...ownerOf(Comment), allow);
access.delete("/comments/:id", ...ownerOf(Comment), allow);
access.post("/favorites", ...bodyClient, allow);
access.get("/favorites/:clientId", ...paramClient, allow);
access.delete("/favorites/:clientId/:productId", ...paramClient, allow);
access.get("/savedCarts/:clientId", ...paramClient, allow);
access.post("/savedCarts/:clientId", ...paramClient, allow);
access.delete("/savedCarts/:clientId", ...paramClient, allow);

access.use(...admin);

module.exports = access;

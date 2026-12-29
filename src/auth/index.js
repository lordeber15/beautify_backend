const verifyToken = require("./verifyToken");
const findClientByEmail = require("../utils/findClientByEmail");

const adminEmails = () =>
  (process.env.ADMIN_EMAILS || "")
    .toLowerCase()
    .split(",")
    .map((email) => email.trim())
    .filter(Boolean);

const deny = (res, status, error) => res.status(status).json({ error });

//* token válido: deja en req.user el email, si es admin y su fila de Client
const authenticate = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) return deny(res, 401, "Login required");

  let payload;
  try {
    payload = await verifyToken(token);
  } catch (error) {
    return deny(res, 401, "Invalid or expired session");
  }
  if (!payload.email) return deny(res, 401, "Email required");

  const email = payload.email.toLowerCase();
  req.user = {
    email,
    //* sin email verificado cualquiera podría registrar la dirección de un admin
    isAdmin: payload.email_verified === true && adminEmails().includes(email),
    client: await findClientByEmail(email),
  };
  next();
};

const notBanned = (req, res, next) =>
  req.user.client?.banned && !req.user.isAdmin
    ? deny(res, 403, "Banned user")
    : next();

const isAdmin = (req, res, next) =>
  req.user.isAdmin ? next() : deny(res, 403, "Admin only");

const hasClient = (req, res, next) =>
  req.user.client ? next() : deny(res, 403, "Client not found");

//* getOwnerId devuelve el id del cliente dueño del recurso
const isOwner = (getOwnerId) => async (req, res, next) => {
  if (req.user.isAdmin) return next();
  const ownerId = await getOwnerId(req);
  return req.user.client && Number(ownerId) === req.user.client.id
    ? next()
    : deny(res, 403, "Not allowed");
};

const admin = [authenticate, isAdmin];
const client = [authenticate, notBanned, hasClient];
const owner = (getOwnerId) => [authenticate, notBanned, isOwner(getOwnerId)];

module.exports = { authenticate, deny, admin, client, owner };

const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const morgan = require("morgan");
const { rateLimit } = require("express-rate-limit");
const router = require("./routes/index.js");
const { frontUrls } = require("./utils/frontUrl");

require("./db.js");

const server = express();

server.name = "API";
//* nº de proxies delante (Render, nginx...) para obtener la IP real del cliente
server.set("trust proxy", Number(process.env.TRUST_PROXY || 0));

server.use(helmet());
server.use(morgan("dev"));
server.use((req, res, next) => {
  const { origin } = req.headers;
  res.vary("Origin");
  if (frontUrls().includes(origin)) {
    res.header("Access-Control-Allow-Origin", origin);
    res.header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

const limit = (max) =>
  rateLimit({
    windowMs: 60 * 1000,
    limit: max,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later" },
  });
server.use(limit(Number(process.env.RATE_LIMIT || 300)));
const strictLimit = limit(30);
server.use("/mercadopago", strictLimit);
server.use("/client/findOrCreate", strictLimit);

server.use(express.urlencoded({ extended: true, limit: "200kb" }));
server.use(express.json({ limit: "200kb" }));
server.use(cookieParser());

//* los detalles de un error interno van al log, no al cliente
server.use((req, res, next) => {
  const json = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode < 500) return json(body);
    console.error(req.method, req.path, body);
    return json({ error: "Internal server error" });
  };
  next();
});

server.use("/", router);

// Error catching endware.
server.use((err, req, res, next) => {
  // eslint-disable-line no-unused-vars
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: err.message });
});

module.exports = server;

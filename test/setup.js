//* los tests borran tablas: nunca deben usar la base del .env
if (!process.env.TEST_DB_URL)
  throw new Error("Define TEST_DB_URL con una base de datos vacía, sólo para tests");
process.env.DB_DEPLOY = process.env.TEST_DB_URL;
process.env.DB_SSL = "false";
//* en los tests el token es el propio email; "!" al final = email sin verificar
process.env.ADMIN_EMAILS = "admin@test.com";
process.env.FRONT_URL = "http://front.test";
process.env.MAIL_ENABLED = "false";
process.env.RATE_LIMIT = "100000";
jest.mock("../src/auth/verifyToken", () => async (token) => {
  if (token === "invalid") throw new Error("invalid");
  return { email: token.replace("!", ""), email_verified: !token.endsWith("!") };
});

const request = require("supertest");
jest.mock("../../src/controllers/MercadoPago/client", () => ({
  createPreference: jest.fn(async () => ({ id: "pref-1" })),
  getPayment: jest.fn(),
}));
const mercadoPago = require("../../src/controllers/MercadoPago/client");
const app = require("../../src/app");
const db = require("../../src/db");

const as = (email) => ({ Authorization: `Bearer ${email}` });
let ana, bob, product, service;

beforeAll(async () => {
  await db.conn.sync({ force: true });
  ana = await db.Client.create({ email: "Ana@test.com", fullName: "Ana" });
  bob = await db.Client.create({ email: "bob@test.com", fullName: "Bob" });
  const category = await db.Category.create({ name: "Lipstick" });
  product = await db.Product.create({
    name: "Lipstick", description: "d", image: "i", price: 20, discount: 5,
    stock: 10, state: true, CategoryId: category.id,
  });
  const professional = await db.Profesional.create({
    fullname: "Pro", mail: "p@test.com", direction: "d", image: "i",
  });
  service = await db.Service.create({
    name: "Nails", description: "d", price: 50, image: "i", duration: "1h",
    ProfesionalId: professional.id,
  });
});
afterAll(() => db.conn.close());

const pay = async (body, status = "approved", amount) => {
  await request(app).post("/mercadopago/create_preference").set(as("ana@test.com")).send(body).expect(200);
  const sent = mercadoPago.createPreference.mock.lastCall[0];
  const total = sent.items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0);
  mercadoPago.getPayment.mockResolvedValue({
    status, external_reference: sent.external_reference, transaction_amount: amount ?? total,
  });
  return sent;
};
const feedback = () => request(app).get("/mercadopago/feedback?payment_id=123&status=approved");

describe("access", () => {
  it.each([
    ["get", "/client"], ["get", "/shops/allDetails"], ["get", "/appointments"],
    ["post", "/products"], ["patch", "/client/ban/1"], ["post", "/shops"], ["get", "/unknown"],
    ["GET", "/Client/"],
  ])("%s %s: 401 without login, 403 for clients", async (method, path) => {
    const m = method.toLowerCase();
    await request(app)[m](path).expect(401);
    await request(app)[m](path).set(as("invalid")).expect(401);
    await request(app)[m](path).set(as("ana@test.com")).expect(403);
  });
  it("admin needs a verified email", async () => {
    await request(app).get("/client").set(as("admin@test.com")).expect(200);
    await request(app).get("/client").set(as("admin@test.com!")).expect(403);
  });
  it.each(["/products", "/categories", "/services", "/profesionals"])("%s is public", (path) =>
    request(app).get(path).expect(200));
  it("clients only reach their own data", async () => {
    await request(app).get(`/favorites/${ana.id}`).set(as("ana@test.com")).expect(200);
    await request(app).get(`/favorites/${bob.id}`).set(as("ana@test.com")).expect(403);
    await request(app).get("/client/bob@test.com").set(as("ana@test.com")).expect(403);
    await request(app).get("/client/ana@test.com").set(as("ana@test.com")).expect(200);
    await request(app).put(`/client/${bob.id}`).set(as("ana@test.com")).send({ phone: "1" }).expect(403);
  });
  it("banned clients are rejected by the server", async () => {
    await bob.update({ banned: true });
    await request(app).get(`/favorites/${bob.id}`).set(as("bob@test.com")).expect(403);
    await bob.update({ banned: false });
  });
  it("findOrCreate uses the email of the token", async () => {
    const { body } = await request(app).post("/client/findOrCreate").set(as("ana@test.com"))
      .send({ email: "bob@test.com" }).expect(200);
    expect(body.id).toBe(ana.id);
  });
  it("only the front origin gets CORS", async () => {
    const ok = await request(app).options("/client").set("Origin", "http://front.test").expect(204);
    expect(ok.headers["access-control-allow-origin"]).toBe("http://front.test");
    expect(ok.headers["access-control-allow-headers"]).toMatch(/Authorization/);
    const bad = await request(app).get("/products").set("Origin", "http://evil.test");
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("tampering", () => {
  it("balance, banned and email can't be changed by the client", async () => {
    await request(app).put(`/client/${ana.id}`).set(as("ana@test.com"))
      .send({ balance: -999, email: "x@x.com", phone: "123" }).expect(200);
    await ana.reload();
    expect([ana.balance, ana.email, ana.phone]).toEqual([null, "Ana@test.com", "123"]);
  });
  it("appointments can't be self-marked as paid", async () => {
    const { body } = await request(app).post("/appointments").set(as("ana@test.com")).send({
      clientId: ana.id, serviceId: service.id, profesionalId: service.ProfesionalId,
      date: "2030-01-01", hour: "09:00:00", paid: true,
    }).expect(201);
    expect(body.paid).toBe(false);
    await request(app).delete(`/appointments/${body.id}`).set(as("bob@test.com")).expect(403);
    await request(app).delete(`/appointments/${body.id}`).set(as("ana@test.com")).expect(204);
  });
  it.each([{}, [], [{ id: 1, quantity: -1 }], [{ id: "x", quantity: 1 }]])(
    "bad cart %j is a 400 and the server stays up", (body) =>
      request(app).post("/mercadopago/create_preference").set(as("ana@test.com")).send(body).expect(400));
});

describe("payments", () => {
  it("uses database prices", async () => {
    const sent = await pay([{ id: product.id, quantity: 2, unit_price: 0.01 }, "bob@test.com"]);
    expect(sent.items[0].unit_price).toBe(15);
  });
  it("forged or unapproved payments register nothing", async () => {
    await request(app).get("/mercadopago/feedback?status=approved&external_reference=ana@test.com")
      .expect("Location", "http://front.test/#/purchaseError");
    await pay([{ id: product.id, quantity: 1 }], "rejected");
    await feedback().expect("Location", /purchaseError/);
    await pay([{ id: product.id, quantity: 1 }], "approved", 1);
    await feedback().expect("Location", /purchaseError/);
    expect(await db.Shop.count()).toBe(0);
  });
  it("an approved payment is registered once, using the balance", async () => {
    await ana.update({ balance: -10 });
    await pay([{ id: product.id, quantity: 2 }, { id: 0, quantity: 1, unit_price: -500 }]);
    await feedback().expect("Location", /purchaseSuccess/);
    await feedback().expect("Location", /userHistory/);
    const shops = await db.Shop.findAll();
    expect(shops.map((s) => s.amount)).toEqual([20]);
    await Promise.all([ana.reload(), product.reload()]);
    expect([ana.balance, product.stock]).toEqual([0, 8]);
    await request(app).delete(`/shops/${shops[0].id}`).set(as("ana@test.com")).expect(200);
    await Promise.all([ana.reload(), product.reload()]);
    expect([ana.balance, product.stock]).toEqual([-20, 10]);
  });
  it("service payment books a paid appointment", async () => {
    await request(app).post("/mercadopago/service_preference").set(as("ana@test.com"))
      .send([{}, { serviceId: service.id, date: "2030-01-02", hour: "09:00:00", clientId: bob.id }, "x"]).expect(200);
    const sent = mercadoPago.createPreference.mock.lastCall[0];
    mercadoPago.getPayment.mockResolvedValue({
      status: "approved", external_reference: sent.external_reference, transaction_amount: 50,
    });
    await request(app).get("/mercadopago/feedbackService?payment_id=9").expect("Location", /purchaseSuccess/);
    const [appointment] = await db.Appointment.findAll();
    expect([appointment.ClientId, appointment.paid]).toEqual([ana.id, true]);
  });
});

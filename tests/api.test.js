const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
process.env.DB_FILE = ":memory:";
process.env.PORT = "0";
delete process.env.DATABASE_URL;
process.env.HOST = "127.0.0.1";
let server, base, token;
const credentials = { email: "demo@shop.test", password: "Demo123!" };
const admin = { email: "admin@shop.test", password: "Admin123!" };
const pay = {
  address: "Test Street 12",
  key: "request-01",
  payment: "approved",
};
before(async () => {
  server = await require("../server").start();
  if (!server.listening)
    await new Promise((resolve) => server.once("listening", resolve));
  base = "http://127.0.0.1:" + server.address().port + "/api/";
});
after(() => server?.close());
async function call(route, body = {}, status = 200, cookie = token) {
  const response = await fetch(base + route, {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: cookie || "" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  assert.equal(response.status, status, route + " " + (result.error || ""));
  if (route === "login" && status === 200)
    return response.headers.get("set-cookie").split(";")[0];
  return result;
}
const state = () => call("state"),
  cart = (id, quantity) => call("cart", { id, quantity });
const quote = async () => (await state()).account.quote;
let count = 0;
function scenario(name, fn) {
  test("API-" + String(++count).padStart(2, "0") + " " + name, fn);
}
scenario("Catalog contains six products", async () =>
  assert.equal((await state()).products.length, 6),
);
scenario("Anonymous account is empty", async () =>
  assert.equal((await state()).account, null),
);
for (const route of [
  "checkout",
  "favorite",
  "admin",
  "cart",
  "orders",
  "stock",
  "cancel",
  "return",
  "coupon",
  "ship",
  "invoice",
  "users",
  "user-role",
  "user-status",
  "return-invoice",
])
  scenario("Anonymous access denied on " + route, () => call(route, {}, 401));
scenario("Invalid email", () =>
  call("register", { ...credentials, email: "abc" }, 422),
);
scenario("Short password", () =>
  call("register", { ...credentials, password: "abc" }, 422),
);
scenario("Duplicate email is case insensitive", () =>
  call("register", { ...credentials, email: "DEMO@shop.test" }, 409),
);
scenario("Register new customer", () =>
  call("register", { ...credentials, email: "qa@shop.test" }),
);
scenario("Wrong password", () =>
  call("login", { ...credentials, password: "incorrect" }, 401),
);
scenario("Password recovery returns a neutral response", async () => {
  const result = await call("recover", { email: "qa@shop.test" });
  assert.deepEqual(result, { ok: true });
  await call(
    "reset",
    { email: "qa@shop.test", key: "exposed-token", password: "Updated123!" },
    422,
  );
});
scenario("Login sets session", async () => {
  token = await call("login", credentials);
  assert.equal((await state()).account.email, credentials.email);
});
scenario("Customer cannot edit stock", () =>
  call("stock", { id: 1, quantity: 5 }, 403),
);
scenario("Customer cannot view admin orders", () => call("admin", {}, 403));
scenario("Checkout rejects empty cart", () => call("checkout", pay, 422));
scenario("Coupon requires items", () =>
  call("coupon", { code: "SAVE10" }, 422),
);
scenario("Favorite added", async () => {
  await call("favorite", { id: 1 });
  assert.deepEqual((await state()).account.favorites, [1]);
});
scenario("Favorite removed", async () => {
  await call("favorite", { id: 1 });
  assert.deepEqual((await state()).account.favorites, []);
});
for (const quantity of [-1, 1.2, 100, "1", null])
  scenario("Reject quantity " + JSON.stringify(quantity), () =>
    call("cart", { id: 1, quantity }, 422),
  );
scenario("Unknown item", () => call("cart", { id: 11, quantity: 1 }, 404));
scenario("Out of stock", () => call("cart", { id: 5, quantity: 1 }, 409));
scenario("Stock limit", () => call("cart", { id: 1, quantity: 13 }, 409));
scenario("Subtotal in cents", async () => {
  await cart(1, 1);
  assert.equal((await quote()).subtotal, 320000);
});
scenario("Shipping below threshold", async () =>
  assert.equal((await quote()).shipping, 20000),
);
scenario("Tax calculation", async () =>
  assert.equal((await quote()).tax, 57600),
);
scenario("Free shipping at threshold", async () => {
  await cart(2, 1);
  assert.equal((await quote()).shipping, 0);
});
for (const code of ["OLD10", "INVALID"])
  scenario("Reject " + code, () => call("coupon", { code }, 422));
scenario("Discount reduces taxable amount", async () => {
  await call("coupon", { code: "SAVE10" });
  assert.equal((await quote()).tax, 81000);
});
scenario("Shipping recalculated after discount", async () =>
  assert.equal((await quote()).shipping, 20000),
);
scenario("Discount cannot stack", async () => {
  await call("coupon", { code: "SAVE10" });
  assert.equal((await quote()).discount, 50000);
});
scenario("SAVE20 applies a 20 percent discount", async () => {
  await call("coupon", { code: "SAVE20" });
  assert.equal((await quote()).discount, 100000);
  await call("coupon", { code: "SAVE10" });
});
scenario("Removing a product recalculates total", async () => {
  await cart(2, 0);
  assert.equal((await quote()).total, 359840);
});
scenario("Missing address", () =>
  call("checkout", { ...pay, address: "" }, 422),
);
scenario("Missing idempotency key", () =>
  call("checkout", { ...pay, key: "" }, 422),
);
scenario("Invalid payment type", () =>
  call("checkout", { ...pay, payment: "cash" }, 422),
);
scenario("Decline preserves stock and cart", async () => {
  const previous = await state();
  await call("checkout", { ...pay, payment: "declined" }, 402);
  assert.deepEqual(await state(), previous);
});
let order;
scenario("Concurrent retries create one order", async () => {
  const [a, b] = await Promise.all([
    call("checkout", pay),
    call("checkout", pay),
  ]);
  assert.equal(a.id, b.id);
  order = a;
  assert.equal(a.total, 359840);
  assert.equal((await state()).account.orders.length, 1);
});
scenario("Inventory decremented once", async () =>
  assert.equal((await state()).products[0].stock, 11),
);
scenario("Cart cleared after payment", async () =>
  assert.equal((await quote()).total, 0),
);
scenario("Conflicting retry", () =>
  call("checkout", { ...pay, address: "Different" }, 409),
);
scenario("Order ownership enforced", async () => {
  const other = await call("login", admin, 200, "");
  await call("cancel", { id: order.id }, 404, other);
});
scenario("Cancellation restores stock", async () => {
  await call("cancel", { id: order.id });
  assert.equal((await state()).products[0].stock, 12);
});
scenario("Cannot reverse twice", () => call("return", { id: order.id }, 409));
scenario("Return restores stock", async () => {
  await cart(2, 2);
  const o = await call("checkout", { ...pay, key: "request-02" });
  await call("return", { id: o.id });
  assert.equal((await state()).products[1].stock, 20);
});
scenario("Admin inventory adjustment and stale cart", async () => {
  await cart(3, 1);
  const a = await call("login", admin, 200, "");
  await call("stock", { id: 3, quantity: 0 }, 200, a);
  await call("checkout", { ...pay, key: "request-03" }, 409);
  assert.equal((await call("admin", {}, 200, a)).orders.length, 2);
});
scenario("Admin can list and change users", async () => {
  const a = await call("login", admin, 200, "");
  const result = await call("users", {}, 200, a);
  assert.equal(result.users.length, 3);
  await call("user-role", { email: "qa@shop.test", admin: true }, 200, a);
  await call("user-status", { email: "qa@shop.test", active: false }, 200, a);
  await call("login", { email: "qa@shop.test", password: "Demo123!" }, 403, "");
});
scenario("Admin can ship a paid order", async () => {
  const a = await call("login", admin, 200, "");
  const all = await call("admin", {}, 200, a);
  const paid = all.orders.find((o) => o.status === "processing");
  if (paid) await call("ship", { id: paid.id }, 200, a);
});
scenario("Logout invalidates session", async () => {
  await call("logout");
  assert.equal((await state()).account, null);
});

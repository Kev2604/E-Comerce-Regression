const http = require("node:http"),
  fs = require("node:fs"),
  crypto = require("node:crypto");
const { randomUUID: id } = crypto;
const port = Number(process.env.PORT || 4175);
const hash = (password, salt) =>
  crypto.scryptSync(password, salt, 32).toString("hex");
function user(email, password, admin = false) {
  const salt = id();
  return {
    email,
    admin,
    active: true,
    salt,
    hash: hash(password, salt),
    cart: {},
    favorites: [],
    orders: [],
    coupon: "",
  };
}
function seed() {
  return {
    users: [
      user("admin@shop.test", "Admin123!", true),
      user("demo@shop.test", "Demo123!"),
    ],
    sessions: {},
    products: [
      ["Aura Pro", "Audio", 3200, 12, "headphones"],
      ["Pulse Mini", "Audio", 1800, 20, "speaker"],
      ["Orbit S", "Relojes", 4500, 6, "watch"],
      ["Frame 35", "Cámaras", 6500, 4, "camera"],
      ["Echo Studio", "Audio", 3500, 0, "headphones"],
      ["Tempo Air", "Relojes", 2700, 9, "watch"],
    ].map(([name, category, price, stock, art], i) => ({
      id: i + 1,
      name,
      category,
      price: price * 100,
      stock,
      art,
    })),
  };
}
async function storage() {
  if (process.env.DATABASE_URL) {
    const pool = new (require("pg").Pool)({
      connectionString: process.env.DATABASE_URL,
    });
    await pool.query(
      "CREATE TABLE IF NOT EXISTS store(id int primary key, body jsonb NOT NULL)",
    );
    await pool.query("INSERT INTO store VALUES(1,$1) ON CONFLICT DO NOTHING", [
      seed(),
    ]);
    return async (fn) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const state = (
          await client.query("SELECT body FROM store WHERE id=1 FOR UPDATE")
        ).rows[0].body;
        const result = fn(state);
        await client.query("UPDATE store SET body=$1 WHERE id=1", [state]);
        await client.query("COMMIT");
        return result;
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    };
  }
  const db = new (require("node:sqlite").DatabaseSync)(
    process.env.DB_FILE || "shop.db",
  );
  db.exec("CREATE TABLE IF NOT EXISTS store(id INTEGER PRIMARY KEY,body TEXT)");
  db.prepare("INSERT OR IGNORE INTO store VALUES (1,?)").run(
    JSON.stringify(seed()),
  );
  return (fn) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const state = JSON.parse(db.prepare("SELECT body FROM store").get().body);
      const result = fn(state);
      db.prepare("UPDATE store SET body=? WHERE id=1").run(
        JSON.stringify(state),
      );
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
}
function check(condition, code, status = 422) {
  if (!condition) throw Object.assign(new Error(code), { status });
}
const recoveryDigest = (key) =>
  crypto.createHash("sha256").update(String(key)).digest("hex");
function quote(u, products) {
  const lines = products
    .filter((p) => u.cart[p.id])
    .map((p) => ({ ...p, quantity: u.cart[p.id] }));
  const subtotal = lines.reduce((sum, p) => sum + p.quantity * p.price, 0);
  const discount =
    u.coupon === "SAVE10"
      ? Math.round(subtotal / 10)
      : u.coupon === "SAVE20"
        ? Math.round(subtotal / 5)
        : 0;
  const tax = Math.round((subtotal - discount) * 0.18);
  const shipping = subtotal && subtotal - discount < 500000 ? 20000 : 0;
  return {
    lines,
    subtotal,
    discount,
    tax,
    shipping,
    total: subtotal - discount + tax + shipping,
  };
}
function route(s, path, b, token) {
  const now = Date.now();
  for (const [key, v] of Object.entries(s.sessions))
    if (v.expires <= now) delete s.sessions[key];
  const session = s.sessions[token];
  let u = s.users.find((x) => x.email === session?.email);
  const email = String(b.email || "")
    .trim()
    .toLowerCase();
  const target = s.users.find((x) => x.email === email);
  const valid = () =>
    check(
      typeof b.password === "string" &&
        b.password.length >= 8 &&
        b.password.length <= 100,
      "PASSWORD_LENGTH",
    );
  if (path === "register") {
    check(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length < 120,
      "INVALID_EMAIL",
    );
    valid();
    check(!target, "EMAIL_EXISTS", 409);
    s.users.push(user(email, b.password));
    return { ok: true };
  }
  if (path === "recover") {
    if (target) {
      const key = id();
      target.reset = {
        digest: recoveryDigest(key),
        until: now + 300000,
      };
      console.log("[LAB] Recovery key for " + email + ": " + key);
    }
    return { ok: true };
  }
  if (path === "reset") {
    check(
      typeof b.key === "string" &&
        /^[a-f0-9-]{36}$/i.test(b.key) &&
        target?.reset?.until > now &&
        recoveryDigest(b.key) === target.reset.digest,
      "INVALID_TOKEN",
    );
    target.hash = hash(b.password, target.salt);
    delete target.reset;
    for (const [k, v] of Object.entries(s.sessions))
      if (v.email === email) delete s.sessions[k];
    return { ok: true };
  }
  if (path === "login") {
    valid();
    check(
      target && hash(b.password, target.salt) === target.hash,
      "INVALID_LOGIN",
      401,
    );
    check(target.active !== false, "ACCOUNT_DISABLED", 403);
    delete s.sessions[token];
    const key = id();
    s.sessions[key] = { email, expires: now + 3600000 };
    return { cookie: key, ok: true };
  }
  if (path === "logout") {
    delete s.sessions[token];
    return { cookie: "", ok: true };
  }
  if (path === "state")
    return {
      products: s.products,
      account: u
        ? {
            email: u.email,
            admin: u.admin,
            orders: u.orders,
            favorites: u.favorites,
            coupon: u.coupon,
            quote: quote(u, s.products),
          }
        : null,
    };
  check(u, "LOGIN_REQUIRED", 401);
  const p = s.products.find((x) => x.id === b.id);
  if (path === "admin") {
    check(u.admin, "FORBIDDEN", 403);
    return {
      orders: s.users.flatMap((a) =>
        a.orders.map((o) => ({ ...o, email: a.email })),
      ),
      users: s.users.map((a) => ({
        email: a.email,
        admin: a.admin,
        active: a.active !== false,
        orderCount: a.orders.length,
      })),
    };
  }
  if (["stock", "cart", "favorite"].includes(path))
    check(p, "UNKNOWN_PRODUCT", 404);
  if (path === "stock") {
    check(u.admin, "FORBIDDEN", 403);
    check(
      Number.isInteger(b.quantity) && b.quantity >= 0 && b.quantity <= 999,
      "INVALID_QUANTITY",
    );
    p.stock = b.quantity;
  } else if (path === "cart") {
    check(
      Number.isInteger(b.quantity) && b.quantity >= 0 && b.quantity <= 99,
      "INVALID_QUANTITY",
    );
    check(b.quantity <= p.stock, "OUT_OF_STOCK", 409);
    if (b.quantity) u.cart[p.id] = b.quantity;
    else delete u.cart[p.id];
    if (!Object.keys(u.cart).length) u.coupon = "";
  } else if (path === "favorite") {
    u.favorites = u.favorites.includes(p.id)
      ? u.favorites.filter((n) => n !== p.id)
      : [...u.favorites, p.id];
  } else if (path === "coupon") {
    check(Object.keys(u.cart).length, "EMPTY_CART");
    check(
      ["", "SAVE10", "SAVE20"].includes(b.code),
      b.code === "OLD10" ? "EXPIRED_COUPON" : "INVALID_COUPON",
    );
    u.coupon = b.code;
  } else if (path === "checkout") {
    check(
      typeof b.key === "string" && /^[\w-]{8,80}$/.test(b.key),
      "INVALID_KEY",
    );
    const prior = u.orders.find((o) => o.key === b.key);
    if (prior) {
      check(
        b.address === prior.address && b.payment === prior.payment,
        "KEY_CONFLICT",
        409,
      );
      return prior;
    }
    const q = quote(u, s.products);
    check(q.lines.length, "EMPTY_CART");
    check(
      typeof b.address === "string" &&
        b.address.trim().length >= 5 &&
        b.address.length <= 150,
      "INVALID_ADDRESS",
    );
    check(
      q.lines.every((l) => l.quantity <= l.stock),
      "OUT_OF_STOCK",
      409,
    );
    check(["approved", "declined"].includes(b.payment), "INVALID_PAYMENT");
    check(b.payment === "approved", "PAYMENT_DECLINED", 402);
    for (const l of q.lines)
      s.products.find((x) => x.id === l.id).stock -= l.quantity;
    const order = {
      ...q,
      id: id(),
      invoice: "INV-" + new Date().toISOString().slice(0, 10).replaceAll("-", "") + "-" + id().slice(0, 8).toUpperCase(),
      key: b.key,
      address: b.address,
      payment: b.payment,
      status: "processing",
      date: new Date().toISOString(),
    };
    u.orders.unshift(order);
    u.cart = {};
    u.coupon = "";
    return order;
  } else if (path === "ship") {
    check(u.admin, "FORBIDDEN", 403);
    const owner = s.users.find((a) => a.orders.some((o) => o.id === b.id));
    const order = owner?.orders.find((o) => o.id === b.id);
    check(order, "UNKNOWN_ORDER", 404);
    check(["processing", "paid"].includes(order.status), "INVALID_ORDER_STATUS", 409);
    order.status = "shipped";
  } else if (path === "invoice") {
    const order =
      u.admin
        ? s.users.flatMap((a) => a.orders).find((o) => o.invoice === b.invoice)
        : u.orders.find((o) => o.invoice === b.invoice);
    check(order, "UNKNOWN_INVOICE", 404);
    return order;
  } else if (path === "users") {
    check(u.admin, "FORBIDDEN", 403);
    return {
      users: s.users.map((a) => ({
        email: a.email,
        admin: a.admin,
        active: a.active !== false,
        orderCount: a.orders.length,
      })),
    };
  } else if (path === "user-role") {
    check(u.admin, "FORBIDDEN", 403);
    check(typeof b.admin === "boolean", "INVALID_ROLE");
    const targetUser = s.users.find((a) => a.email === b.email);
    check(targetUser, "UNKNOWN_USER", 404);
    check(targetUser.email !== u.email, "SELF_ROLE_CHANGE", 409);
    targetUser.admin = b.admin;
  } else if (path === "user-status") {
    check(u.admin, "FORBIDDEN", 403);
    check(typeof b.active === "boolean", "INVALID_STATUS");
    const targetUser = s.users.find((a) => a.email === b.email);
    check(targetUser, "UNKNOWN_USER", 404);
    check(targetUser.email !== u.email, "SELF_STATUS_CHANGE", 409);
    targetUser.active = b.active;
  } else if (path === "return-invoice") {
    check(typeof b.invoice === "string", "INVALID_INVOICE");
    const order = u.orders.find((o) => o.invoice === b.invoice);
    check(order, "UNKNOWN_INVOICE", 404);
    check(["processing", "paid", "shipped"].includes(order.status), "ALREADY_REVERSED", 409);
    order.status = "returned";
    for (const l of order.lines)
      s.products.find((x) => x.id === l.id).stock += l.quantity;
  } else if (["cancel", "return"].includes(path)) {
    const order = u.orders.find((o) => o.id === b.id);
    check(order, "UNKNOWN_ORDER", 404);
    check(
      ["processing", "paid", "shipped"].includes(order.status),
      "ALREADY_REVERSED",
      409,
    );
    order.status = path === "cancel" ? "cancelled" : "returned";
    for (const l of order.lines)
      s.products.find((x) => x.id === l.id).stock += l.quantity;
  } else check(false, "UNKNOWN_ROUTE", 404);
  return { ok: true };
}
async function start() {
  const transaction = await storage();
  return http
    .createServer(async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; frame-ancestors 'none'",
      );
      const url = req.url.split("?")[0];
      if (
        req.method === "GET" &&
        ["/", "/app.js", "/style.css"].includes(url)
      ) {
        res.setHeader(
          "Content-Type",
          {
            "/": "text/html",
            "/app.js": "text/javascript",
            "/style.css": "text/css",
          }[url] + "; charset=utf-8",
        );
        return res.end(
          fs.readFileSync(
            __dirname + "/public" + (url === "/" ? "/index.html" : url),
          ),
        );
      }
      res.setHeader("Content-Type", "application/json");
      try {
        if (url === "/health") return res.end('{"ok":true}');
        check(
          req.method === "POST" && url.startsWith("/api/"),
          "UNKNOWN_ROUTE",
          404,
        );
        check(
          req.headers["content-type"]?.startsWith("application/json"),
          "JSON_REQUIRED",
          415,
        );
        let body = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          body += chunk;
          check(body.length <= 8192, "TOO_LARGE", 413);
        }
        let data;
        try {
          data = JSON.parse(body);
        } catch {
          check(false, "INVALID_JSON", 400);
        }
        check(
          data && typeof data === "object" && !Array.isArray(data),
          "INVALID_BODY",
          400,
        );
        const token = req.headers.cookie?.match(
          /(?:^|; *)sid=([a-f0-9-]+)/,
        )?.[1];
        const result = await transaction((s) =>
          route(s, url.slice(5), data, token),
        );
        if ("cookie" in result) {
          res.setHeader(
            "Set-Cookie",
            "sid=" +
              result.cookie +
              "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" +
              (result.cookie ? 3600 : 0),
          );
          delete result.cookie;
        }
        res.end(JSON.stringify(result));
      } catch (e) {
        res.statusCode = e.status || 500;
        res.end(
          JSON.stringify({ error: e.status ? e.message : "SERVER_ERROR" }),
        );
      }
    })
    .listen(port, process.env.HOST || "127.0.0.1", () =>
      console.log("ShopQA ready on port " + port),
    );
}
if (require.main === module) start();
module.exports = { start };

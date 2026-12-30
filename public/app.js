const $ = (s) => document.querySelector(s),
  content = $("section"),
  notice = $("aside");
let account,
  products,
  page = "home",
  adminOrders = [],
  adminUsers = [],
  adminTab = "inventory",
  attempt;
const safe = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const money = (c) => "RD$ " + (c / 100).toFixed(2);
const button = (name, text, value = "", primary = false, disabled = false) =>
  `<button type="button" data-cy="${name}" data-value="${value}" class="${primary ? "solid" : ""}" ${disabled ? "disabled" : ""}>${text}</button>`;
const paths = {
  headphones:
    "M18 63V46a32 32 0 0 1 64 0v17 M18 48h12v35H18Q8 82 8 68V60Q8 48 18 48M82 48H70v35h12Q92 82 92 68V60Q92 48 82 48",
  speaker:
    "M32 9h36q9 0 9 9v64q0 9-9 9H32q-9 0-9-9V18q0-9 9-9M65 62a15 15 0 1 1-30 0 15 15 0 1 1 30 0M56 29a6 6 0 1 1-12 0 6 6 0 1 1 12 0",
  watch:
    "M35 23V6h30v17M35 77v17h30V77M35 23h30q12 0 12 12v30q0 12-12 12H35q-12 0-12-12V35q0-12 12-12M50 35v15l12 7",
  camera:
    "M8 32h20l7-12h30l7 12h20v48H8zM68 54a18 18 0 1 1-36 0 18 18 0 1 1 36 0M80 42h2",
};
const art = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 100 100"><path d="${paths[k]}" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="5" fill="none"/></svg>`;
async function api(route, data = {}) {
  const res = await fetch("/api/" + route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error);
  return result;
}
function displayError(e) {
  notice.textContent =
    {
      PAYMENT_DECLINED: "Pago rechazado. Tu carrito sigue disponible.",
      OUT_OF_STOCK: "Inventario insuficiente",
      INVALID_LOGIN: "Credenciales incorrectas",
      EXPIRED_COUPON: "Cupón vencido",
      INVALID_COUPON: "Cupón inválido",
      EMAIL_EXISTS: "Este correo ya existe",
      LOGIN_REQUIRED: "Inicia sesión para continuar",
    }[e.message] || e.message;
  window.scrollTo(0, 0);
}
function catalog() {
  const term = $("#search").value.trim().toLowerCase(),
    category = $("#category").value;
  let items = products.filter(
    (p) =>
      p.name.toLowerCase().includes(term) &&
      (!category || category === p.category) &&
      (page !== "favorites" || account.favorites.includes(p.id)),
  );
  if ($("#sort").value)
    items.sort((a, b) => (a.price - b.price) * Number($("#sort").value));
  $(".grid").innerHTML =
    items
      .map(
        (p) =>
          `<article data-id="${p.id}"><div class="art">${art(p.art)}</div><div class="row"><h3>${p.name}</h3>${button("favorite", account?.favorites.includes(p.id) ? "♥ Favorito" : "♡ Favorito", p.id)}</div><small>${p.category} · ${p.stock} disponibles</small><div class="row"><strong>${money(p.price)}</strong>${button("add", p.stock ? "Agregar" : "Agotado", p.id, true, !p.stock)}</div></article>`,
      )
      .join("") || "<p>Sin productos</p>";
}
const input = (name, label, type = "text", extra = "") =>
  `<label>${label}<input required type="${type}" name="${name}" data-cy="${name}" ${extra}></label>`;
const submit = (text) =>
  `<button class="solid" data-cy="submit">${text}</button>`;
const statuses = {
  processing: "Procesando",
  paid: "Pagado",
  shipped: "Enviado",
  cancelled: "Cancelado",
  returned: "Devuelto",
};
function orders(rows) {
  return (
    rows
      .map(
        (o) =>
          `<article><small>${safe(o.email || "")} · ${o.date.slice(0, 10)} · ${safe(o.invoice || o.id)}</small><h3>${statuses[o.status] || o.status} · ${money(o.total)}</h3><p>${o.lines.map((l) => l.name + " × " + l.quantity).join(", ")}</p>${button("print-invoice", "Ver factura", o.invoice || "")}${page === "orders" && ["processing", "paid", "shipped"].includes(o.status) ? button("return-invoice", "Solicitar devolución", o.invoice) : ""}${page === "admin" && ["processing", "paid"].includes(o.status) ? button("ship", "Marcar enviado", o.id) : ""}</article>`,
      )
      .join("") || "<p>Sin pedidos</p>"
  );
}
async function printInvoice(invoice) {
  const order = await api("invoice", { invoice });
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) throw Error("Ventana bloqueada");
  win.document.write(
    `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${safe(order.invoice)}</title><style>body{font:16px system-ui;max-width:800px;margin:40px auto;color:#1a1938}table{width:100%;border-collapse:collapse}th,td{padding:10px;border-bottom:1px solid #ddd;text-align:left}.total{text-align:right;font-size:20px}@media print{button{display:none}}</style></head><body><h1>ShopQA · Factura</h1><p><b>${safe(order.invoice)}</b><br>${safe(order.date)}<br>${safe(order.address)}</p><table><thead><tr><th>Producto</th><th>Cantidad</th><th>Importe</th></tr></thead><tbody>${order.lines.map((l) => `<tr><td>${safe(l.name)}</td><td>${l.quantity}</td><td>${money(l.quantity * l.price)}</td></tr>`).join("")}</tbody></table><p class="total">Subtotal: ${money(order.subtotal)}<br>Descuento: ${money(order.discount)}<br>Impuesto: ${money(order.tax)}<br>Envío: ${money(order.shipping)}<br><b>Total: ${money(order.total)}</b></p><button onclick="print()">Imprimir</button></body></html>`,
  );
  win.document.close();
}
async function show(next = page, msg = "") {
  const state = await api("state");
  account = state.account;
  products = state.products;
  page =
    !account &&
    !["home", "login", "register", "recover", "reset"].includes(next)
      ? "login"
      : next;
  if (page === "admin") {
    const admin = await api("admin");
    adminOrders = admin.orders;
    adminUsers = admin.users;
  }
  notice.textContent = msg;
  $("nav").innerHTML =
    button("home", "Tienda") +
    (account
      ? button("favorites", "Favoritos") +
        button("orders", "Pedidos") +
        button(
          "basket",
          "Carrito (" +
            account.quote.lines.reduce((n, l) => n + l.quantity, 0) +
            ")",
        ) +
        (account.admin ? button("admin", "Administrar") : "") +
        button("logout", "Salir")
      : button("login", "Acceder", "", true));
  $('nav [data-cy="' + page + '"]')?.classList.add("active");
  if (["home", "favorites"].includes(page)) {
    content.innerHTML =
      (page === "home"
        ? `<div class="hero row"><div><small>SHOPQA / AUDIO</small><h1>Escucha cada detalle.</h1><p>Descuentos con SAVE10 o SAVE20</p>${button("promo", "Explorar audio", "", true)}</div>${art("headphones")}</div>`
        : "<h1>Favoritos</h1>") +
      `<div class="row"><h2>Catálogo</h2><input id="search" aria-label="Buscar" placeholder="Buscar producto"><select id="category" aria-label="Categoría"><option value="">Todas las categorías</option><option>Audio</option><option>Relojes</option><option>Cámaras</option></select><select id="sort" aria-label="Ordenar"><option value="">Ordenar</option><option value="1">Menor precio</option><option value="-1">Mayor precio</option></select></div><div class="grid"></div>`;
    for (const s of ["#search", "#category", "#sort"]) $(s).oninput = catalog;
    return catalog();
  }
  const title = {
    login: "Iniciar sesión",
    register: "Crear cuenta",
    recover: "Recuperar acceso",
    reset: "Cambiar contraseña",
  }[page];
  if (title) {
    content.innerHTML =
      page === "recover"
        ? `<form id="recover"><h2>Recuperar acceso</h2>${input("email", "Correo de prueba", "email")}${submit("Solicitar recuperación")}<hr>${button("login", "Volver a iniciar sesión")}<p><small>Laboratorio · Si la cuenta existe, se generará una clave local de un solo uso.</small></p></form>`
        : page === "reset"
          ? `<form id="reset"><h2>Cambiar contraseña</h2>${input("email", "Correo de prueba", "email")}${input("key", "Clave de recuperación")}${input("password", "Nueva contraseña (8 caracteres mínimo)", "password", 'minlength="8"')}${submit("Cambiar contraseña")}<hr>${button("recover", "Solicitar otra clave")}${button("login", "Volver a iniciar sesión")}</form>`
          : `<form id="${page}"><h2>${title}</h2>${input("email", "Correo de prueba", "email")}${input("password", "Contraseña (8 caracteres mínimo)", "password", 'minlength="8"')}${submit(title)}<hr>${button("login", "Acceder")}${button("register", "Registro")}${button("recover", "Olvidé mi contraseña")}<p><small>Laboratorio · Usa solo datos ficticios.</small></p></form>`;
    return;
  }
  if (page === "orders") {
    content.innerHTML = "<h1>Mis pedidos</h1>" + orders(account.orders);
    return;
  }
  if (page === "admin") {
    content.innerHTML =
      "<h1>Administración</h1>" +
      `<div class="admin-tabs">${button("admin-tab-inventory", "Inventario", "", adminTab === "inventory")}${button("admin-tab-orders", "Pedidos", "", adminTab === "orders")}${button("admin-tab-users", "Usuarios", "", adminTab === "users")}</div>` +
      (adminTab === "inventory"
        ? "<h2>Inventario</h2>" +
          products
            .map(
              (p) =>
                `<form class="row" data-id="${p.id}"><b>${p.name}</b>${input("quantity", "Unidades", "number", 'min="0" max="999" value="' + p.stock + '"')}${submit("Actualizar")}</form>`,
            )
            .join("")
        : adminTab === "orders"
          ? "<h2>Todos los pedidos</h2>" + orders(adminOrders)
          : "<h2>Usuarios</h2>" +
            (adminUsers
              .map(
                (u) =>
                  `<article class="row"><div><b>${safe(u.email)}</b><br><small>${u.orderCount} pedidos · ${u.active ? "Activo" : "Inactivo"} · ${u.admin ? "Administrador" : "Cliente"}</small></div><div>${button("user-role", u.admin ? "Quitar admin" : "Hacer admin", u.email)} ${button("user-status", u.active ? "Desactivar" : "Activar", u.email)}</div></article>`,
              )
              .join("") || "<p>Sin usuarios</p>"));
    return;
  }
  const q = account.quote;
  content.innerHTML =
    "<h1>Carrito</h1>" +
    (q.lines.length
      ? q.lines
          .map(
            (l) =>
              `<article class="row"><b>${l.name}</b><div>${button("less", "−", l.id)} ${l.quantity} ${button("add", "+", l.id)}</div><strong>${money(l.quantity * l.price)}</strong>${button("remove", "Eliminar", l.id)}</article>`,
          )
          .join("") +
        `<form id="coupon">${input("code", "Cupón", "text", 'value="' + account.coupon + '"')}${submit("Aplicar")}${button("clear", "Quitar cupón")}</form><div class="panel">${["Subtotal", "Descuento", "Impuesto (18 %)", "Envío", "Total"].map((label, i) => `<p class="row">${label}<b data-cy="amount-${i}">${money([q.subtotal, -q.discount, q.tax, q.shipping, q.total][i])}</b></p>`).join("")}<small>Envío gratis desde RD$ 5,000 después del descuento.</small></div><form id="checkout"><h2>Finalizar compra</h2>${input("address", "Dirección ficticia", "text", 'minlength="5" maxlength="150"')}<label>Pago simulado<select name="payment"><option value="approved">Aprobado</option><option value="declined">Rechazado</option></select></label>${submit("Confirmar pedido")}</form>`
      : "<p>Carrito vacío</p>");
}
document.onclick = async (event) => {
  const el = event.target.closest("button[type=button]");
  if (!el) return;
  const { cy: action, value } = el.dataset,
    n = Number(value);
  try {
    if (action === "admin-tab-inventory") {
      adminTab = "inventory";
      return await show("admin");
    }
    if (action === "admin-tab-orders") {
      adminTab = "orders";
      return await show("admin");
    }
    if (action === "admin-tab-users") {
      adminTab = "users";
      return await show("admin");
    }
    if (action === "ship") {
      await api("ship", { id: value });
      return await show("admin", "Pedido marcado como enviado");
    }
    if (action === "print-invoice") {
      await printInvoice(value);
      return;
    }
    if (action === "return-invoice") {
      await api("return-invoice", { invoice: value });
      return await show("orders", "Devolución registrada");
    }
    if (action === "user-role") {
      const u = adminUsers.find((x) => x.email === value);
      await api("user-role", { email: value, admin: !u.admin });
      return await show("admin", "Rol de usuario actualizado");
    }
    if (action === "user-status") {
      const u = adminUsers.find((x) => x.email === value);
      await api("user-status", { email: value, active: !u.active });
      return await show("admin", "Estado de usuario actualizado");
    }
    if (action === "promo") {
      $("#category").value = "Audio";
      catalog();
      return;
    }
    if (["demo", "manager"].includes(action)) {
      const admin = action === "manager";
      await api("login", {
        email: admin ? "admin@shop.test" : "demo@shop.test",
        password: admin ? "Admin123!" : "Demo123!",
      });
      return await show("home");
    }
    if (["add", "remove", "less", "favorite"].includes(action) && !account)
      return await show("login");
    if (["add", "remove", "less"].includes(action)) {
      const qty = account.quote.lines.find((l) => l.id === n)?.quantity || 0;
      await api("cart", {
        id: n,
        quantity: action === "remove" ? 0 : qty + (action === "add" ? 1 : -1),
      });
      attempt = null;
    } else if (action === "favorite") await api("favorite", { id: n });
    else if (action === "clear") {
      await api("coupon", { code: "" });
      attempt = null;
    } else if (["cancel", "return"].includes(action))
      await api(action, { id: value });
    else if (action === "logout") {
      await api("logout");
      attempt = null;
      return await show("home");
    } else return await show(action);
    await show(page, action === "add" ? "Carrito actualizado" : "");
  } catch (e) {
    displayError(e);
  }
};
document.onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target,
    b = Object.fromEntries(new FormData(form)),
    action = form.id || "stock";
  const btn = form.querySelector("[data-cy=submit]");
  btn.disabled = true;
  try {
    if (action === "stock") {
      b.quantity = Number(b.quantity);
      b.id = Number(form.dataset.id);
    }
    if (action === "checkout") {
      const signature = JSON.stringify([account.email, account.quote, b]);
      if (attempt?.signature !== signature)
        attempt = { signature, key: crypto.randomUUID() };
      b.key = attempt.key;
    }
    await api(action, b);
    if (action === "recover") {
      await show(
        "reset",
        "Si la cuenta existe, revisa la terminal del servidor para obtener la clave local.",
      );
      $("[name=email]").value = b.email;
      return;
    }
    if (action === "checkout") attempt = null;
    await show(
      {
        stock: "admin",
        register: "login",
        reset: "login",
        login: "home",
        checkout: "orders",
        coupon: "basket",
      }[action],
      action === "checkout"
        ? "Compra confirmada"
        : action === "login"
          ? ""
          : "Cambios guardados",
    );
  } catch (err) {
    displayError(err);
  } finally {
    btn.disabled = false;
  }
};
show().catch(displayError);

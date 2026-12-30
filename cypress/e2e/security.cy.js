describe("Seguridad", () => {
  it("SEC-01 health no expone datos sensibles", () => {
    cy.request("/health").then(({ status, body }) => {
      expect(status).to.eq(200);
      expect(body).to.deep.eq({ ok: true });
    });
  });

  it("SEC-02 endpoints privados rechazan clientes anonimos", () => {
    cy.request({
      url: "/api/admin",
      method: "POST",
      body: {},
      failOnStatusCode: false,
    }).then(({ status, body }) => {
      expect(status).to.eq(401);
      expect(body.error).to.eq("LOGIN_REQUIRED");
    });
  });

  it("SEC-03 respuestas requieren Content-Type JSON", () => {
    cy.request({
      url: "/api/state",
      method: "POST",
      body: {},
      failOnStatusCode: false,
    }).then(({ status, headers }) => {
      expect(status).to.eq(200);
      expect(headers["content-type"]).to.include("application/json");
    });
  });

  it("SEC-04 JSON malformado devuelve 400", () => {
    cy.request({
      url: "/api/state",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
      failOnStatusCode: false,
    }).then(({ status, body }) => {
      expect(status).to.eq(400);
      expect(body.error).to.eq("INVALID_JSON");
    });
  });

  it("SEC-05 payload excesivo devuelve 413", () => {
    cy.request({
      url: "/api/state",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{" + '"x":"'.padEnd(9000, "a") + '"}',
      failOnStatusCode: false,
      timeout: 10000,
    }).then(({ status, body }) => {
      expect(status).to.eq(413);
      expect(body.error).to.eq("TOO_LARGE");
    });
  });

  it("SEC-06 recuperacion no expone el token al navegador", () => {
    cy.request("POST", "/api/recover", {
      email: "demo@shop.test",
    }).then(({ body }) => {
      expect(body).not.to.have.property("demoToken");
      expect(body).to.deep.eq({ ok: true });
    });
  });

  it("SEC-07 rutas desconocidas no revelan detalles internos", () => {
    cy.request("POST", "/api/login", {
      email: "demo@shop.test",
      password: "Demo123!",
    });
    cy.request({
      url: "/api/does-not-exist",
      method: "POST",
      body: {},
      failOnStatusCode: false,
    }).then(({ status, body }) => {
      expect(status).to.eq(404);
      expect(body.error).to.eq("UNKNOWN_ROUTE");
    });
  });

  it("SEC-08 cabecera CSP bloquea incrustacion", () => {
    cy.request("/").then(({ headers }) => {
      expect(headers["content-security-policy"]).to.include("frame-ancestors 'none'");
    });
  });
});

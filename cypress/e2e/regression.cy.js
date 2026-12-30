import { shop, get } from "../pages/shop";
import queries from "../fixtures/search.json";
describe("Catalog and checkout", () => {
  beforeEach(() => shop.login());
  it("UI-16 administration modules", () => {
    cy.request("POST", "/api/login", {
      email: "admin@shop.test",
      password: "Admin123!",
    });
    cy.visit("/");
    get("admin").click();
    cy.contains("Administración");
    get("admin-tab-orders").click();
    cy.contains("Todos los pedidos");
    get("admin-tab-users").click();
    cy.contains("Usuarios");
  });
  queries.forEach(([term, count], i) =>
    it("UI-0" + (4 + i) + " search " + term, () => {
      cy.get("#search").type(term);
      cy.get("article").should("have.length", count);
    }),
  );
  it("UI-07 audio category", () => {
    get("promo").click();
    cy.get("article").should("have.length", 3);
  });
  it("UI-08 sort prices", () => {
    cy.get("#sort").select("1");
    cy.get("article").first().should("contain", "Pulse Mini");
  });
  it("UI-09 sold out", () =>
    cy.get('[data-id="5"] [data-cy=add]').should("be.disabled"));
  it("UI-10 discounted total", () => {
    shop.add();
    get("code").type("SAVE10");
    cy.get("#coupon button").first().click();
    get("amount-4").should("contain", "3598.40");
  });
  it("UI-11 remove item", () => {
    shop.add();
    get("remove").click();
    cy.contains("Carrito vacío");
  });
  it("UI-12 rejected payment", () => {
    shop.add();
    cy.get("[name=payment]").select("declined");
    shop.checkout();
    cy.contains("Pago rechazado");
    get("basket").should("contain", "(1)");
  });
  it("UI-13 return an order", () => {
    shop.add();
    shop.checkout();
    get("return-invoice").first().click();
    cy.contains("Devolución registrada");
  });
  it("UI-14 controlled service outage", () => {
    shop.add();
    cy.intercept("POST", "/api/checkout", {
      statusCode: 503,
      body: { error: "TEMPORARILY_UNAVAILABLE" },
    });
    shop.checkout();
    cy.contains("TEMPORARILY_UNAVAILABLE");
  });
  it("UI-15 favorites", () => {
    cy.get('[data-id="1"] [data-cy=favorite]').click();
    cy.contains("♥ Favorito");
    get("favorites").click();
    cy.get("article").should("have.length", 1);
  });
});

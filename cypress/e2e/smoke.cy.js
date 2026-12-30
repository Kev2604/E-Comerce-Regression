import { shop, get } from "../pages/shop";
describe("Smoke", () => {
  it("UI-01 browse six products", () => {
    cy.visit("/");
    cy.get("article").should("have.length", 6);
  });
  it("UI-02 customer session", () => {
    shop.login();
    get("logout").click();
    get("login").should("exist");
  });
  it("UI-03 buy and return by invoice", () => {
    shop.login();
    shop.add();
    shop.checkout();
    cy.contains("Compra confirmada");
    get("return-invoice").first().click();
    cy.contains("Devolución registrada");
  });
});

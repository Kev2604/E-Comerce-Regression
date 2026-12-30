import { faker } from "@faker-js/faker";
export const get = (name) => cy.get('[data-cy="' + name + '"]');
export const shop = {
  login() {
    const user = {
      email: faker.string.uuid() + "@shop.test",
      password: "Demo123!",
    };
    cy.request("POST", "/api/register", user);
    cy.request("POST", "/api/login", user);
    cy.visit("/");
    get("basket").should("exist");
  },
  add() {
    cy.get('[data-id="1"] [data-cy=add]').click();
    get("basket").should("contain", "(1)").click();
    get("address").should("exist");
  },
  checkout() {
    get("address").type("Demo Street 123");
    cy.get("#checkout button").click();
  },
};

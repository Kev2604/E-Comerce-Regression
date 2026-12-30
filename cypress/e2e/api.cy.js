describe("API", () => {
  it("CY-01 health", () =>
    cy.request("/health").its("body.ok").should("eq", true));
  it("CY-02 private cart", () =>
    cy
      .request({
        url: "/api/cart",
        method: "POST",
        body: { id: 1, quantity: 1 },
        failOnStatusCode: false,
      })
      .its("status")
      .should("eq", 401));
});

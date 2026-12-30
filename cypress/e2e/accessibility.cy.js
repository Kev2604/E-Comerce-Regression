describe("Accesibilidad", () => {
  beforeEach(() => {
    cy.visit("/");
    cy.injectAxe();
  });

  it("A11Y-01 catalogo cumple WCAG 2.1 AA", () => {
    cy.checkA11y(null, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
  });

  it("A11Y-02 formulario de acceso cumple WCAG 2.1 AA", () => {
    cy.get('[data-cy="login"]').click();
    cy.injectAxe();
    cy.checkA11y(null, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
  });

  it("A11Y-03 boton de exploracion tiene nombre visible", () => {
    cy.contains("button", "Explorar audio")
      .should("be.visible")
      .and("have.css", "background-color")
      .and("not.eq", "rgba(0, 0, 0, 0)");
  });
});

describe('Власник', () => {
  it('додає новий заклад', () => {
    cy.loginAs('owner');
    cy.contains('button', 'Додати заклад').click();
    cy.get('#venueName').type('E2E Espresso Bar');
    cy.get('#venueAddress').type('м. Ужгород, вул. Корзо, 1');
    cy.contains('button', 'Зберегти та почати').click();
    cy.get('[role="dialog"]').should('not.exist');
    cy.contains('h3', 'E2E Espresso Bar').should('be.visible');
  });

  it('не дає створити заклад з назвою, що вже існує', () => {
    cy.loginAs('owner');
    cy.get('h3')
      .first()
      .invoke('text')
      .then((existing) => {
        cy.contains('button', 'Додати заклад').click();
        cy.get('#venueName').type(existing.trim());
        cy.get('#venueAddress').type('м. Ужгород, вул. Корзо, 2');
        cy.contains('button', 'Зберегти та почати').click();
        cy.get('[role="alert"]').should('contain.text', 'Заклад з такою назвою вже існує');
      });
  });

  it('генерує посилання-запрошення для нового працівника', () => {
    cy.loginAs('owner', '/owner/team');
    cy.contains('button', 'Запросити працівника').click();
    cy.get('#inviteName').type('Ковальчук Ірина');
    cy.contains('button', 'Згенерувати запрошення').click();
    cy.get('input[aria-label="Посилання-запрошення"]')
      .invoke('val')
      .should('match', /^https:\/\/shiftpay\.ua\/invite\//);
  });
});

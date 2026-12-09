const today = new Date().toLocaleDateString('uk-UA');

describe('Повний життєвий цикл зміни', () => {
  it('подання → погодження → виплата → підтвердження отримання', () => {
    cy.loginAs('employee');
    cy.contains('button', 'Подати зміну').click();
    cy.get('#shiftNote').type('Зміна для e2e');
    cy.contains('button', 'Відправити на модерацію').click();
    cy.contains('td', 'На модерації').should('exist');

    cy.loginAs('admin', '/admin/adjustments');
    cy.get('aside nav').should('contain.text', '3 на розгляді');
    cy.contains('h3', 'Бондаренко Олексій').should('contain.text', today);
    cy.contains('button', 'Погодити як подано').click();
    cy.get('aside nav').should('contain.text', '2 на розгляді');

    cy.loginAs('owner', '/owner/shifts');
    cy.contains('button', 'Провести виплату').click();
    cy.contains('button', 'Підтвердити виплату').click();
    cy.contains('Виплату проведено').should('be.visible');
    cy.contains('button', 'Готово').click();
    cy.contains('button', 'Провести виплату').should('be.disabled');

    cy.loginAs('employee');
    cy.contains('Власник надіслав виплату').should('be.visible');
    cy.contains('button', 'Гроші прийшли').click();
    cy.contains('01.09 – 15.09.2026').should('be.visible');
    cy.contains('button', 'Гроші прийшли').click();
    cy.contains('Отримання виплати').should('be.visible');
    cy.get('aside nav').contains('button', 'Архів чеків та виплат').click();
    cy.contains('td', 'SP-').should('exist');
  });
});

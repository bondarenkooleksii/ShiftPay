import { api } from '../support/e2e-api';

describe('Працівник', () => {
  beforeEach(() => {
    cy.loginAs('employee');
  });

  it('подає зміну, і вона з’являється зі статусом «На модерації»', () => {
    cy.intercept('POST', api('/shifts')).as('createShift');
    cy.contains('button', 'Подати зміну').click();
    cy.get('#shiftNote').type('Тестова зміна');
    cy.contains('button', 'Відправити на модерацію').click();
    cy.wait('@createShift').then(({ request, response }) => {
      expect(request.body).to.have.property('note', 'Тестова зміна');
      expect(response?.statusCode).to.eq(201);
    });
    cy.get('[role="dialog"]').should('not.exist');
    cy.contains('td', 'На модерації').should('exist');
  });

  it('не дає подати другу зміну на ту саму дату', () => {
    cy.contains('button', 'Подати зміну').click();
    cy.contains('button', 'Відправити на модерацію').click();
    cy.get('[role="dialog"]').should('not.exist');
    cy.contains('button', 'Подати зміну').click();
    cy.contains('button', 'Відправити на модерацію').click();
    cy.get('[role="alert"]').should('contain.text', 'Зміну на цю дату вже подано');
  });

  it('зберігає зміни профілю після перезавантаження', () => {
    cy.visit('/employee/settings');
    cy.get('#telegram').clear().type('e2e_barista');
    cy.contains('button', 'Зберегти зміни').click();
    cy.contains('Профіль збережено').should('be.visible');
    cy.reload();
    cy.get('#telegram').should('have.value', '@e2e_barista');
  });

  it('перевіряє IBAN перед збереженням', () => {
    cy.visit('/employee/settings');
    cy.get('#iban').clear().type('UA12');
    cy.contains('IBAN має починатися з UA і містити 27 цифр').should('be.visible');
    cy.get('#iban').should('have.attr', 'aria-invalid', 'true');
  });
});

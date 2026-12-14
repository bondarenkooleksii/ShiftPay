import { api } from '../support/e2e-api';

describe('Адміністратор', () => {
  beforeEach(() => {
    cy.loginAs('admin', '/admin/adjustments');
  });

  it('погоджує заявки, і лічильник у меню зменшується до нуля', () => {
    cy.get('aside nav').should('contain.text', '2 на розгляді');
    cy.contains('button', 'Погодити як подано').click();
    cy.get('aside nav').should('contain.text', '1 на розгляді');
    cy.contains('button', 'Погодити як подано').click();
    cy.get('aside nav').should('not.contain.text', 'на розгляді');
  });

  it('надсилає PATCH з новим статусом зміни', () => {
    cy.intercept('PATCH', api('/shifts/*')).as('decide');
    cy.contains('button', 'Погодити як подано').click();
    cy.wait('@decide').its('request.body').should('have.property', 'status', 'confirmed');
  });
});

import { api } from './e2e-api';

export type Role = 'employee' | 'admin' | 'owner';

interface Account {
  tab: string;
  email: string;
  password: string;
}

const TOKEN_KEY = 'shiftpay.token';

Cypress.Commands.add('resetDb', () => {
  cy.request('POST', api('/dev/reset'));
});

Cypress.Commands.add('loginByUi', (role: Role) => {
  cy.fixture<Record<Role, Account>>('accounts').then((accounts) => {
    const account = accounts[role];
    cy.visit('/login');
    cy.get('[role="tablist"]').contains('button', account.tab).click();
    cy.get('#loginEmail').type(account.email);
    cy.get('#loginPassword').type(account.password, { log: false });
    cy.get('button[type="submit"]').click();
    cy.location('pathname').should('eq', `/${role}`);
  });
});

Cypress.Commands.add('loginAs', (role: Role, path: string = `/${role}`) => {
  cy.fixture<Record<Role, Account>>('accounts').then((accounts) => {
    const { email, password } = accounts[role];
    cy.request('POST', api('/auth/login'), { email, password, role })
      .its('body.token')
      .then((token: string) => {
        cy.visit(path, {
          onBeforeLoad(win) {
            win.sessionStorage.removeItem(TOKEN_KEY);
            win.localStorage.setItem(TOKEN_KEY, token);
          },
        });
      });
  });
});

beforeEach(() => {
  cy.clearLocalStorage();
  cy.resetDb();
});

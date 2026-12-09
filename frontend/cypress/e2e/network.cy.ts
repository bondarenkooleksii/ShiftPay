import { api } from '../support/e2e-api';

describe('Стани мережі (cy.intercept)', () => {
  it('показує індикатор завантаження, поки сервер відповідає', () => {
    cy.intercept('GET', api('/shifts*'), (req) => {
      req.on('response', (res) => {
        res.setDelay(1500);
      });
    }).as('shifts');
    cy.loginAs('employee');
    cy.contains('[role="status"]', 'Завантаження даних…').should('be.visible');
    cy.wait('@shifts');
    cy.get('[role="status"]').should('not.exist');
  });

  it('показує помилку сервера і повторює запит кнопкою', () => {
    cy.intercept(
      { method: 'GET', url: api('/shifts*'), times: 1 },
      {
        statusCode: 500,
        body: { message: 'Сервер тимчасово недоступний' },
      }
    ).as('shiftsFail');
    cy.loginAs('employee');
    cy.wait('@shiftsFail');
    cy.contains('[role="alert"]', 'Сервер тимчасово недоступний').should('be.visible');

    cy.intercept('GET', api('/shifts*')).as('shiftsOk');
    cy.contains('button', 'Спробувати ще раз').click();
    cy.wait('@shiftsOk').its('response.statusCode').should('eq', 200);
    cy.contains('Сервер тимчасово недоступний').should('not.exist');
  });

  it('показує дані з фікстури замість відповіді сервера', () => {
    cy.intercept('GET', api('/shifts*'), { body: [] }).as('emptyShifts');
    cy.loginAs('employee');
    cy.wait('@emptyShifts');
    cy.contains('td', 'На модерації').should('not.exist');
  });

  it('завершує сесію, якщо сервер відповів 401', () => {
    cy.intercept('GET', api('/auth/me'), {
      statusCode: 401,
      body: { message: 'Сесія завершилась' },
    });
    cy.loginAs('employee');
    cy.location('pathname').should('eq', '/login');
  });

  it('повідомляє про відсутність зʼєднання з сервером', () => {
    cy.loginAs('owner');
    cy.intercept('POST', api('/venues'), { forceNetworkError: true });
    cy.contains('button', 'Додати заклад').click();
    cy.get('#venueName').type('Офлайн заклад');
    cy.contains('button', 'Зберегти та почати').click();
    cy.get('[role="alert"]').should('contain.text', 'Немає зʼєднання з сервером');
  });
});

import { api } from '../support/e2e-api';

const fillForm = (email: string) => {
  cy.get('#regName').type('Шевченко Олена');
  cy.get('#regEmail').type(email);
  cy.get('#regPhone').type('+380 50 777 88 99');
  cy.get('#regVenue').click();
  cy.contains('[role="option"]', 'Поділ').click();
  cy.get('#regPassword').type('password123', { log: false });
  cy.get('#regConfirm').type('password123', { log: false });
};

describe('Реєстрація', () => {
  beforeEach(() => {
    cy.visit('/login');
    cy.contains('a', 'Зареєструватися').click();
    cy.location('pathname').should('eq', '/register');
  });

  it('показує помилки валідації для порожньої форми', () => {
    cy.contains('button', 'Зареєструватися').click();
    cy.contains('Вкажіть прізвище та імʼя').should('be.visible');
    cy.contains('Вкажіть коректну електронну пошту').should('be.visible');
    cy.contains('Вкажіть коректний номер телефону').should('be.visible');
    cy.contains('Оберіть заклад').should('be.visible');
    cy.contains('Пароль має містити від 8 символів').should('be.visible');
  });

  it('не приймає різні паролі', () => {
    fillForm('olena@example.com');
    cy.get('#regConfirm').clear().type('other-password');
    cy.contains('button', 'Зареєструватися').click();
    cy.contains('Паролі не збігаються').should('be.visible');
    cy.location('pathname').should('eq', '/register');
  });

  it('створює акаунт працівника, входить і показує кабінет', () => {
    cy.intercept('POST', api('/auth/register')).as('register');
    fillForm('olena@example.com');
    cy.contains('button', 'Зареєструватися').click();
    cy.wait('@register').then(({ request, response }) => {
      expect(request.body).to.include({
        role: 'employee',
        email: 'olena@example.com',
        venue: 'Coffee Corner • Поділ',
      });
      expect(response?.statusCode).to.eq(201);
    });
    cy.location('pathname').should('eq', '/employee');
    cy.contains('Шевченко Олена').should('be.visible');
  });

  it('новий акаунт може увійти повторно за email і паролем', () => {
    fillForm('olena@example.com');
    cy.contains('button', 'Зареєструватися').click();
    cy.location('pathname').should('eq', '/employee');
    cy.clearLocalStorage();
    cy.visit('/login');
    cy.get('#loginEmail').type('olena@example.com');
    cy.get('#loginPassword').type('password123', { log: false });
    cy.get('button[type="submit"]').click();
    cy.location('pathname').should('eq', '/employee');
  });

  it('не дає зареєструвати поштою, яка вже існує', () => {
    fillForm('barista@shiftpay.ua');
    cy.contains('button', 'Зареєструватися').click();
    cy.get('[role="alert"]').should('contain.text', 'Акаунт з такою поштою вже існує');
    cy.location('pathname').should('eq', '/register');
  });

  it('пропонує обрати роль: працівник або власник', () => {
    cy.get('[role="tab"]').should('have.length', 2);
    cy.contains('[role="tab"]', 'Працівник').should('have.attr', 'aria-selected', 'true');
    cy.get('#regPhone').should('exist');
    cy.get('#regVenue').should('exist');
    cy.contains('[role="tab"]', 'Власник').click().should('have.attr', 'aria-selected', 'true');
    cy.get('#regPhone').should('not.exist');
    cy.get('#regVenue').should('not.exist');
  });

  it('реєструє власника без телефону й закладу та відкриває кабінет власника', () => {
    cy.intercept('POST', api('/auth/register')).as('register');
    cy.contains('[role="tab"]', 'Власник').click();
    cy.get('#regName').type('Коваленко Ірина');
    cy.get('#regEmail').type('iryna@example.com');
    cy.get('#regPassword').type('password123', { log: false });
    cy.get('#regConfirm').type('password123', { log: false });
    cy.contains('button', 'Зареєструватися').click();
    cy.wait('@register').then(({ request, response }) => {
      expect(request.body).to.include({ role: 'owner', email: 'iryna@example.com' });
      expect(response?.statusCode).to.eq(201);
    });
    cy.location('pathname').should('eq', '/owner');
    cy.contains('Коваленко Ірина').should('be.visible');
  });

  it('власник входить повторно через вкладку «Власник»', () => {
    cy.contains('[role="tab"]', 'Власник').click();
    cy.get('#regName').type('Коваленко Ірина');
    cy.get('#regEmail').type('iryna@example.com');
    cy.get('#regPassword').type('password123', { log: false });
    cy.get('#regConfirm').type('password123', { log: false });
    cy.contains('button', 'Зареєструватися').click();
    cy.location('pathname').should('eq', '/owner');
    cy.clearLocalStorage();
    cy.visit('/login');
    cy.get('[role="tablist"]').contains('button', 'Власник').click();
    cy.get('#loginEmail').type('iryna@example.com');
    cy.get('#loginPassword').type('password123', { log: false });
    cy.get('button[type="submit"]').click();
    cy.location('pathname').should('eq', '/owner');
  });

  it('повертає на вхід за посиланням «Увійти»', () => {
    cy.contains('a', 'Увійти').click();
    cy.location('pathname').should('eq', '/login');
  });
});

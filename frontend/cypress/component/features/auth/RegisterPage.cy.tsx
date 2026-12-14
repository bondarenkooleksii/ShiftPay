import RegisterPage from '../../../../src/features/auth/RegisterPage/RegisterPage';
import { db } from '../../../../src/mocks/server/db';
import { tokenStorage } from '../../../../src/shared/api/client';
import { appState, expectCall, failApi, location, mountWithApp } from '../../../support/mount';

const VENUE = 'Coffee Corner • Поділ';

const fillCommon = (email = 'olena@example.com') => {
  cy.get('#regName').type('Шевченко Олена');
  cy.get('#regEmail').type(email);
  cy.get('#regPassword').type('password123');
  cy.get('#regConfirm').type('password123');
};

const fillEmployee = (email?: string, phone = '+380 50 777 88 99') => {
  fillCommon(email);
  cy.get('#regPhone').type(phone);
  cy.get('#regVenue').click();
  cy.contains('[role="option"]', 'Поділ').click();
};

const submit = () => cy.get('button[type="submit"]').click();

describe('RegisterPage', () => {
  it('renders the role tabs with owner first and an even split', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    cy.get('[role="tab"]').should('have.length', 2);
    cy.get('[role="tab"]').eq(0).should('contain', 'Власник');
    cy.get('[role="tab"]').eq(1).should('contain', 'Працівник');
    cy.contains('[role="tab"]', 'Працівник').should('have.attr', 'aria-selected', 'true');
    cy.get('[role="tab"]').then(($tabs) => {
      const [first, second] = [...$tabs].map((t) => Math.round(t.getBoundingClientRect().width));
      expect(first).to.eq(second);
    });
    cy.get('[role="tablist"]').then(($list) => {
      const tab = $list.find('[role="tab"]')[0].getBoundingClientRect().width;
      const list = $list[0].getBoundingClientRect().width;
      expect(tab / list).to.be.within(0.45, 0.5);
    });
  });

  it('shows all employee fields and loads venues into the select', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    cy.get('#regName, #regEmail, #regPhone, #regPassword, #regConfirm').should('have.length', 5);
    cy.get('#regVenue').click();
    cy.get('[role="option"]').should('have.length', db.data.venues.length);
    cy.contains('[role="option"]', 'Поділ').click();
    cy.get('#regVenue').should('contain', 'Поділ');
    cy.contains('a', 'Увійти').should('have.attr', 'href', '/login');
    cy.contains('Ставку встановлює власник').should('be.visible');
  });

  it('hides phone and venue for the owner role and swaps the hint', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    cy.contains('[role="tab"]', 'Власник').click().should('have.attr', 'aria-selected', 'true');
    cy.get('#regPhone').should('not.exist');
    cy.get('#regVenue').should('not.exist');
    cy.contains('Акаунт власника дає доступ').should('be.visible');
    cy.contains('[role="tab"]', 'Працівник').click();
    cy.get('#regPhone').should('exist');
    cy.get('#regVenue').should('exist');
  });

  it('shows validation errors for an empty employee form and sends nothing', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    cy.contains('Вкажіть прізвище та імʼя').should('not.exist');
    submit();
    cy.contains('Вкажіть прізвище та імʼя').should('be.visible');
    cy.contains('Вкажіть коректну електронну пошту').should('be.visible');
    cy.contains('Вкажіть коректний номер телефону').should('be.visible');
    cy.contains('Оберіть заклад').should('be.visible');
    cy.contains('Пароль має містити від 8 символів').should('be.visible');
    cy.get('#regName').should('have.attr', 'aria-invalid', 'true');
    cy.get('[role="alert"]').should('not.exist');
    appState('status', 'guest');
  });

  it('validates the name, email, phone and password formats', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    cy.get('#regName').type('Олена');
    cy.get('#regEmail').type('not-an-email');
    cy.get('#regPhone').type('12345');
    cy.get('#regPassword').type('short');
    cy.get('#regConfirm').type('short');
    submit();
    cy.contains('Вкажіть прізвище та імʼя').should('be.visible');
    cy.contains('Вкажіть коректну електронну пошту').should('be.visible');
    cy.contains('Вкажіть коректний номер телефону').should('be.visible');
    cy.contains('Пароль має містити від 8 символів').should('be.visible');
    cy.contains('Паролі не збігаються').should('not.exist');
  });

  it('rejects mismatched passwords', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    fillEmployee();
    cy.get('#regConfirm').clear().type('different-password');
    submit();
    cy.contains('Паролі не збігаються').should('be.visible');
    cy.get('#regConfirm').should('have.attr', 'aria-invalid', 'true');
  });

  it('does not require phone or venue for the owner', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    cy.contains('[role="tab"]', 'Власник').click();
    submit();
    cy.contains('Вкажіть прізвище та імʼя').should('be.visible');
    cy.contains('Вкажіть коректний номер телефону').should('not.exist');
    cy.contains('Оберіть заклад').should('not.exist');
  });

  it('toggles password visibility for both password fields', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    cy.get('#regPassword').should('have.attr', 'type', 'password');
    cy.get('button[aria-label="Показати пароль"]').click();
    cy.get('#regPassword').should('have.attr', 'type', 'text');
    cy.get('#regConfirm').should('have.attr', 'type', 'text');
    cy.get('button[aria-label="Приховати пароль"]').click();
    cy.get('#regPassword').should('have.attr', 'type', 'password');
  });

  it('registers an employee, signs in and reports the role', () => {
    const onRegisterSuccess = cy.stub().as('success');
    mountWithApp(<RegisterPage onRegisterSuccess={onRegisterSuccess} />, { path: '/register' });
    fillEmployee();
    submit();
    cy.contains('button[type="submit"]', 'Створення акаунта…').should('be.disabled');
    cy.get('@success').should('have.been.calledWith', 'employee');
    appState('status', 'authenticated');
    appState('role', 'employee');
    expectCall('POST', '/api/auth/register', {
      role: 'employee',
      name: 'Шевченко Олена',
      email: 'olena@example.com',
      venue: VENUE,
    });
    cy.window().then((win) => {
      expect(win.localStorage.getItem('shiftpay.token')).to.match(/^mock\./);
      expect(tokenStorage.get()).to.match(/^mock\./);
    });
    cy.wrap(null).should(() => {
      const account = db.data.accounts.find((a) => a.email === 'olena@example.com')!;
      expect(account.role).to.eq('employee');
      const member = db.data.team.find((m) => m.id === account.memberId)!;
      expect(member.venue).to.eq(VENUE);
      expect(member.rate).to.eq(0);
      expect(member.active).to.eq(true);
    });
  });

  it('registers an owner without a phone or venue', () => {
    const onRegisterSuccess = cy.stub().as('success');
    mountWithApp(<RegisterPage onRegisterSuccess={onRegisterSuccess} />, { path: '/register' });
    cy.contains('[role="tab"]', 'Власник').click();
    fillCommon('iryna@example.com');
    submit();
    cy.get('@success').should('have.been.calledWith', 'owner');
    appState('role', 'owner');
    expectCall('POST', '/api/auth/register', { role: 'owner', email: 'iryna@example.com' });
    cy.wrap(null).should(() => {
      const account = db.data.accounts.find((a) => a.email === 'iryna@example.com')!;
      expect(account.role).to.eq('owner');
      expect(account.memberId).to.eq(undefined);
    });
  });

  it('works without a success callback', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    fillEmployee();
    submit();
    appState('status', 'authenticated');
  });

  it('shows the server error for an email that already exists', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    fillEmployee('barista@shiftpay.ua');
    submit();
    cy.get('[role="alert"]').should('have.text', 'Акаунт з такою поштою вже існує');
    cy.get('button[type="submit"]').should('not.be.disabled');
    location().should('have.text', '/register');
  });

  it('shows the server error for a phone that already exists', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    fillEmployee('unique@example.com', '+380 67 123 45 67');
    submit();
    cy.get('[role="alert"]').should('have.text', 'Акаунт з таким телефоном вже існує');
  });

  it('shows a network error when the server is unreachable', () => {
    failApi('POST', '/api/auth/register', '', 0);
    mountWithApp(<RegisterPage />, { path: '/register' });
    fillEmployee();
    submit();
    cy.get('[role="alert"]').should('have.text', 'Немає зʼєднання з сервером');
  });

  it('clears the server error when the role changes', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    fillEmployee('barista@shiftpay.ua');
    submit();
    cy.get('[role="alert"]').should('exist');
    cy.contains('[role="tab"]', 'Власник').click();
    cy.get('[role="alert"]').should('not.exist');
  });

  it('does not submit twice while a request is in flight', () => {
    mountWithApp(<RegisterPage />, { path: '/register' });
    fillEmployee();
    cy.get('form').submit();
    cy.get('form').submit();
    appState('status', 'authenticated');
    cy.wrap(null).should(() => {
      const created = db.data.accounts.filter((a) => a.email === 'olena@example.com');
      expect(created).to.have.length(1);
    });
  });
});

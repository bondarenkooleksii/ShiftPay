import type { Role } from '../support/e2e';

const ROUTES: Array<[role: Role, path: string, title: string]> = [
  ['employee', '/employee', 'Особистий кабінет'],
  ['employee', '/employee/archive', 'Архів чеків та виплат'],
  ['employee', '/employee/settings', 'Налаштування профілю'],
  ['admin', '/admin', 'Журнал робочих змін'],
  ['admin', '/admin/adjustments', 'Коригування заявок'],
  ['admin', '/admin/workers', 'Працівники на зміні'],
  ['admin', '/admin/settings', 'Налаштування зміни'],
  ['owner', '/owner', 'Мої заклади'],
  ['owner', '/owner/team', 'Команда та ролі'],
  ['owner', '/owner/shifts', 'Зміни та виплати'],
  ['owner', '/owner/analytics', 'Аналітика'],
  ['owner', '/owner/settings', 'Налаштування'],
  ['owner', '/owner/support', 'Підтримка'],
];

const SIDEBAR: Record<Role, Array<[label: string, path: string]>> = {
  employee: [
    ['Архів чеків та виплат', '/employee/archive'],
    ['Налаштування профілю', '/employee/settings'],
  ],
  admin: [
    ['Коригування заявок', '/admin/adjustments'],
    ['Працівники на зміні', '/admin/workers'],
    ['Налаштування зміни', '/admin/settings'],
  ],
  owner: [
    ['Команда та ролі', '/owner/team'],
    ['Зміни та виплати', '/owner/shifts'],
    ['Аналітика', '/owner/analytics'],
    ['Налаштування', '/owner/settings'],
    ['Підтримка', '/owner/support'],
  ],
};

describe('Маршрути та навігація', () => {
  ROUTES.forEach(([role, path, title]) => {
    it(`відкриває ${path}`, () => {
      cy.loginAs(role, path);
      cy.get('h1').should('contain.text', title);
    });
  });

  (Object.keys(SIDEBAR) as Role[]).forEach((role) => {
    it(`бокове меню ролі ${role} веде на свої сторінки`, () => {
      cy.loginAs(role);
      SIDEBAR[role].forEach(([label, path]) => {
        cy.get('aside nav').contains('button', label).click();
        cy.location('pathname').should('eq', path);
      });
    });
  });

  it('перенаправляє на вхід, якщо сесії немає', () => {
    cy.visit('/owner');
    cy.location('pathname').should('eq', '/login');
  });

  it('повертає користувача на його головну сторінку з чужої ролі', () => {
    cy.loginAs('employee', '/owner/team');
    cy.location('pathname').should('eq', '/employee');
  });

  it('показує сторінку 404 і повертає до входу', () => {
    cy.visit('/unknown-route-shiftpay-test');
    cy.contains('404').should('be.visible');
    cy.contains('Сторінку не знайдено').should('be.visible');
    cy.contains('Повернутися до входу').click();
    cy.location('pathname').should('eq', '/login');
  });
});

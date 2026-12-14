describe('Автентифікація', () => {
  it('відкриває сторінку входу та перемикає ролі', () => {
    cy.visit('/');
    cy.contains('Вхід у систему').should('be.visible');
    cy.get('[role="tablist"]').contains('button', 'Власник').click();
    cy.contains('owner@shiftpay.ua').should('be.visible');
    cy.get('[role="tablist"]').contains('button', 'Працівник').click();
    cy.contains('barista@shiftpay.ua').should('be.visible');
  });

  (['employee', 'admin', 'owner'] as const).forEach((role) => {
    it(`входить через форму з роллю ${role}`, () => {
      cy.loginByUi(role);
      cy.get('aside nav').should('be.visible');
    });
  });

  it('показує помилку при невірному паролі', () => {
    cy.visit('/login');
    cy.get('#loginEmail').type('barista@shiftpay.ua');
    cy.get('#loginPassword').type('wrong-password');
    cy.get('button[type="submit"]').click();
    cy.get('[role="alert"]').should('contain.text', 'Невірний email/телефон або пароль');
    cy.location('pathname').should('eq', '/login');
  });

  it('не пускає акаунт, що не має обраної ролі', () => {
    cy.visit('/login');
    cy.get('[role="tablist"]').contains('button', 'Власник').click();
    cy.get('#loginEmail').type('barista@shiftpay.ua');
    cy.get('#loginPassword').type('barista123');
    cy.get('button[type="submit"]').click();
    cy.get('[role="alert"]').should('contain.text', 'не має ролі');
  });

  it('зберігає сесію після перезавантаження, якщо обрано «Запамʼятати мене»', () => {
    cy.visit('/login');
    cy.get('#loginEmail').type('barista@shiftpay.ua');
    cy.get('#loginPassword').type('barista123');
    cy.contains('label', "Запам'ятати мене").find('input[type="checkbox"]').check();
    cy.get('button[type="submit"]').click();
    cy.location('pathname').should('eq', '/employee');
    cy.window().its('localStorage').invoke('getItem', 'shiftpay.token').should('be.a', 'string');
    cy.reload();
    cy.location('pathname').should('eq', '/employee');
  });

  it('без «Запамʼятати мене» тримає токен лише в sessionStorage', () => {
    cy.loginByUi('employee');
    cy.window().its('sessionStorage').invoke('getItem', 'shiftpay.token').should('be.a', 'string');
    cy.window().its('localStorage').invoke('getItem', 'shiftpay.token').should('be.null');
  });

  it('виходить з акаунту і знову закриває захищені сторінки', () => {
    cy.loginAs('admin');
    cy.get('button[title="Вийти з акаунту"]').click();
    cy.location('pathname').should('eq', '/login');
    cy.visit('/admin');
    cy.location('pathname').should('eq', '/login');
  });
});

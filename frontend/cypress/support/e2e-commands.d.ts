import type { Role } from './e2e';

declare global {
  namespace Cypress {
    interface Chainable {
      resetDb(): Chainable<void>;
      loginByUi(role: Role): Chainable<void>;
      loginAs(role: Role, path?: string): Chainable<void>;
    }
  }
}

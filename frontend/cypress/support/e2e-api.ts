export const api = (path: string) => `${Cypress.expose('apiUrl') as string}${path}`;

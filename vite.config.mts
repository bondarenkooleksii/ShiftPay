import path from 'node:path';
import { fileURLToPath } from 'node:url';
import frontendConfig from './frontend/vite.config.ts';

const frontendRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), 'frontend');

export default {
  ...frontendConfig,
  root: frontendRoot,
};

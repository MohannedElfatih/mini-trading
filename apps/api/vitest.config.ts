import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@sarwa/shared': resolve(__dirname, '../../libs/shared/src/index.ts'),
    },
  },
  test: {
    name: 'api',
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
});

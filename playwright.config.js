// @ts-check
import { defineConfig, devices } from '@playwright/test';

const testDatabaseUrl = process.env.MW_TEST_DB_URL;
const databaseName = testDatabaseUrl?.split(/[/?#]/).filter(Boolean).pop() || '';

if (!testDatabaseUrl || databaseName !== 'marcenwork_test') {
  throw new Error('Defina MW_TEST_DB_URL para a base isolada marcenwork_test.');
}
if (process.env.DB_URL && process.env.DB_URL !== testDatabaseUrl) {
  throw new Error('DB_URL deve corresponder a MW_TEST_DB_URL durante os testes.');
}

export default defineConfig({
  testDir: './tests',
  globalSetup: './tests/global-setup.ts',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.MW_TEST_BASE_URL || 'http://localhost:5500',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});

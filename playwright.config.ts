import { defineConfig } from '@playwright/test';
import { defineBddProject } from 'playwright-bdd';
import { env } from './config/env';

const isCI = !!process.env.CI;
const apiUse = { baseURL: env.apiUrl, extraHTTPHeaders: { Accept: 'application/json' } };

export default defineConfig({
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // Be polite to the shared public demo API.
  workers: isCI ? 2 : 3,
  timeout: 30_000,

  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  metadata: { suite: 'api', target: env.target, apiUrl: env.apiUrl },

  projects: [
    // Code-first Playwright specs
    { name: 'api', testDir: 'specs', use: apiUse },

    // BDD: features/*.feature → generated specs in .features-gen/ (`npx bddgen`; npm scripts do this)
    {
      ...defineBddProject({
        name: 'api-bdd',
        features: 'features/**/*.feature',
        steps: 'steps/**/*.ts',
      }),
      use: apiUse,
    },
  ],
});

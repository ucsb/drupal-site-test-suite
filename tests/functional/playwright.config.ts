import Module from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Specs live in custom extensions, outside this workspace, so put its
// node_modules first on the resolution path before they load. The config
// itself imports nothing from Playwright, so it loads whatever copy of
// @playwright/test the shell would otherwise resolve.
const here = path.dirname(fileURLToPath(import.meta.url));
const workspaceModules = path.join(here, '..', 'node_modules');
process.env.NODE_PATH = [workspaceModules, process.env.NODE_PATH]
  .filter(Boolean)
  .join(path.delimiter);
(Module as unknown as { _initPaths: () => void })._initPaths();

/**
 * Browser behavior specs owned by custom modules, themes, and profiles.
 *
 * Run through `drush utest:playwright`, which discovers the specs, resolves
 * any site configuration they declare, and converts the results into the
 * unified findings format.
 */
export default {
  testDir: path.resolve(here, '../../web'),
  testMatch: '**/custom/**/tests/playwright/**/*.spec.ts',
  // All specs drive one site; extra workers only add load.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  reporter: [
    ['list'],
    ['json', { outputFile: process.env.BROWSER_JSON_REPORT || 'reports/browser/playwright.json' }],
  ] as [string, Record<string, unknown>?][],
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:8888',
    browserName: 'chromium' as const,
    ignoreHTTPSErrors: true,
    trace: 'on-first-retry' as const,
    screenshot: 'only-on-failure' as const,
    navigationTimeout: 90000,
    actionTimeout: 30000,
  },
  expect: { timeout: 10000 },
};

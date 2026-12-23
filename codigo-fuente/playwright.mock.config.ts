import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import { authFile } from './helpers/authDir';

dotenv.config();

/**
 * Configuración para ejecutar la suite contra la MAQUETA local (mock-sgsi/).
 * No modifica playwright.config.ts. Los reportes van a carpetas separadas
 * (playwright-report-mock/, test-results-mock/) para no mezclarlos con los reales.
 *
 * Los resultados contra la maqueta NO son evidencia del SGSI real.
 */
const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173';
const channel = process.env.MOCK_BROWSER_CHANNEL ?? 'chrome'; // '' = Chromium de Playwright

export default defineConfig({
  testDir: './tests',
  globalSetup: './global-setup.ts',
  fullyParallel: false,
  retries: 0,
  workers: 2,
  reporter: [
    ['html', { outputFolder: 'playwright-report-mock', open: 'never' }],
    ['list'],
  ],
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    locale: 'es-CL',
    timezoneId: 'America/Santiago',
    storageState: authFile('admin'),
  },
  projects: [
    {
      name: 'chrome',
      use: { ...devices['Desktop Chrome'], ...(channel ? { channel } : {}), storageState: authFile('admin') },
    },
  ],
  outputDir: 'test-results-mock/',
});

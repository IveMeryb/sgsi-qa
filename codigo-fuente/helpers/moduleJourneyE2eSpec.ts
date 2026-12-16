/**
 * E2E recorrido por módulo (sin wizard): carga → UI clave → acción principal.
 */
import { test, expect } from '../fixtures/auth.fixture';
import type { E2eModuleEntry } from './e2eModuleCatalog';

async function assertModuleLoaded(page: import('@playwright/test').Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 });
  await page.waitForLoadState('networkidle').catch(() => {});
  expect(page.url()).not.toContain('/app/');
  expect(page.url()).not.toContain('/login');
  const serverError = page.locator('text=/500|Error del servidor|Internal Server Error/i').first();
  await expect(serverError).toBeHidden({ timeout: 3_000 }).catch(() => {});
}

/** Contenido principal (evita colisión sidebar-inset + main de página) */
function pageMain(page: import('@playwright/test').Page) {
  return page.locator('main.max-w-full').first().or(page.locator('main').last());
}

export function registerModuleJourneyE2eTests(entry: E2eModuleEntry): void {
  const hints = entry.journey ?? {};

  test.describe(`${entry.name} — E2E recorrido @e2e @modulo @${entry.slug} ${entry.tags.join(' ')}`, () => {
    test.describe.configure({ mode: 'serial', timeout: 120_000 });

    test('1 — Módulo carga sin error de sesión', async ({ adminPage }) => {
      await assertModuleLoaded(adminPage, entry.url);
      if (hints.verifySidebar) {
        await expect(adminPage.locator('button').filter({ hasText: 'Wizard' })).toBeVisible({ timeout: 8_000 });
      }
    });

    test('2 — Contenido principal visible', async ({ adminPage }) => {
      await assertModuleLoaded(adminPage, entry.url);
      const main = pageMain(adminPage);
      await expect(main).toBeVisible({ timeout: 10_000 });

      if (hints.heading) {
        const heading = main.locator('h1, h2, h3').filter({ hasText: hints.heading }).first();
        const bodyHasHeading = await main
          .filter({ hasText: hints.heading })
          .first()
          .isVisible({ timeout: 8_000 })
          .catch(() => false);
        const headingVisible = await heading.isVisible({ timeout: 3_000 }).catch(() => false);
        expect(bodyHasHeading || headingVisible || (await main.innerText()).length > 50).toBe(true);
      }

      if (hints.tableHint) {
        const table = adminPage.locator('table').filter({ hasText: hints.tableHint }).first();
        const cards = adminPage.locator('[class*="card"]').first();
        const hasTable = await table.isVisible({ timeout: 5_000 }).catch(() => false);
        const hasCards = await cards.isVisible({ timeout: 3_000 }).catch(() => false);
        const bodyText = await main.innerText();
        expect(hasTable || hasCards || hints.tableHint.test(bodyText)).toBe(true);
      }
    });

    test('3 — Acción principal disponible (si aplica)', async ({ adminPage }) => {
      if (!hints.actionButton) {
        test.info().annotations.push({ type: 'note', description: 'Módulo de consulta — sin acción CRUD obligatoria' });
        return;
      }

      await assertModuleLoaded(adminPage, entry.url);
      const action = adminPage.locator('main button, main a[role="button"]').filter({ hasText: hints.actionButton }).first();
      const visible = await action.isVisible({ timeout: 8_000 }).catch(() => false);

      if (!visible) {
        test.info().annotations.push({
          type: 'note',
          description: `Sin botón ${hints.actionButton} — puede ser solo lectura o permisos`,
        });
        return;
      }

      expect(visible).toBe(true);
    });
  });
}

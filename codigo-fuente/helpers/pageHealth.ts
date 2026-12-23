import { expect, type Page } from '@playwright/test';

/** Textos con los que una pantalla informa un fallo del servidor. */
const SERVER_ERROR = /Error\s*5\d\d|Error del servidor|Internal Server Error|Algo sali[oó] mal/i;

/**
 * Verifica que la pantalla actual NO muestre un error del servidor.
 * Una URL correcta no basta: una pantalla puede conservar la ruta y aun así mostrar un error.
 */
export async function expectNoServerError(page: Page): Promise<void> {
  await expect(page.getByText(SERVER_ERROR)).toHaveCount(0);
}

/** Verifica que la tabla principal de la pantalla tenga al menos `min` filas de datos. */
export async function expectTableHasRows(page: Page, min = 1): Promise<void> {
  await expect.poll(() => page.locator('table tbody tr').count(), { timeout: 10_000 }).toBeGreaterThanOrEqual(min);
}

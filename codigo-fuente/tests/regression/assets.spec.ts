/**
 * @regression @assets
 * Tests de regresión para el Inventario de Activos.
 * Ruta: /esgsi/asset-inventory/
 *
 * Columnas reales de la tabla: Código | Nombre | Tipo | Propietario | Grupo | C | I | A | Criticidad | Acciones
 * Botones: "Agregar activo", "Importar Excel", "Exportar Excel", "Configurar flujo"
 */
import { test, expect } from '../../fixtures/auth.fixture';

test.describe('Inventario de Activos @regression @assets', () => {

  test.beforeEach(async ({ assetsPage }) => {
    await assetsPage.goto();
  });

  test('debe cargar la página con la tabla de activos', async ({ assetsPage }) => {
    await expect(assetsPage.tableRows.first()).toBeVisible({ timeout: 15_000 });
  });

  test('debe mostrar los botones de acción principales', async ({ assetsPage }) => {
    await expect(assetsPage.addAssetBtn).toBeVisible();
    await expect(assetsPage.importExcelBtn).toBeVisible();
    await expect(assetsPage.exportExcelBtn).toBeVisible();
  });

  test('debe mostrar las tabs de vigencia del inventario', async ({ assetsPage }) => {
    await expect(assetsPage.activeTab).toBeVisible();
    await expect(assetsPage.deletedTab).toBeVisible();
  });

  test('la búsqueda por nombre debe filtrar la tabla', async ({ assetsPage }) => {
    const rowsBefore = await assetsPage.getRowCount();
    expect(rowsBefore).toBeGreaterThan(1);

    await assetsPage.searchAsset('Política');
    // Debe quedar al menos una fila, menos que antes, y todas deben contener el término buscado
    await expect.poll(() => assetsPage.getRowCount()).toBeLessThan(rowsBefore);
    const rows = await assetsPage.tableRows.allTextContents();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.toLowerCase()).toContain('política');
  });

  test('limpiar búsqueda restaura todos los activos', async ({ assetsPage }) => {
    const rowsBefore = await assetsPage.getRowCount();
    await assetsPage.searchAsset('xxxxxxxinexistente');
    await expect.poll(() => assetsPage.getRowCount()).toBe(0);
    await assetsPage.searchAsset('');
    await expect.poll(() => assetsPage.getRowCount()).toBe(rowsBefore);
  });

  test('la pestaña "No Vigentes" muestra activos dados de baja', async ({ assetsPage }) => {
    const activeRows = await assetsPage.tableRows.allTextContents();
    // El número entre paréntesis de la pestaña debe coincidir con las filas que se listan
    const label = (await assetsPage.deletedTab.textContent()) ?? '';
    const expected = Number(label.match(/\((\d+)\)/)?.[1]);
    await assetsPage.switchToDeleted();
    await expect.poll(() => assetsPage.getRowCount()).toBe(expected);
    expect(await assetsPage.tableRows.allTextContents()).not.toEqual(activeRows);
  });

  test('el botón "Agregar activo" abre el formulario y un activo nuevo queda en la tabla', async ({ assetsPage }) => {
    const rowsBefore = await assetsPage.getRowCount();
    const name = `Activo QA ${Date.now()}`;
    await assetsPage.createAsset(name);   // falla si el formulario no se abre
    await expect(assetsPage.assetDialog).toBeHidden();
    await expect.poll(() => assetsPage.getRowCount()).toBe(rowsBefore + 1);
    await expect(assetsPage.tableRows.filter({ hasText: name })).toHaveCount(1);
  });

  test('las columnas de la tabla son las esperadas', async ({ page }) => {
    await page.goto('/esgsi/asset-inventory/');
    await page.waitForLoadState('networkidle');
    const headers = await page.locator('th').allTextContents();
    expect(headers.some(h => h.includes('Nombre'))).toBe(true);
    expect(headers.some(h => h.includes('Tipo'))).toBe(true);
    expect(headers.some(h => h.includes('Criticidad'))).toBe(true);
  });

  test('ordenar por Código ordena la tabla y un segundo clic invierte el orden', async ({ assetsPage }) => {
    await expect(assetsPage.sortByCode).toBeVisible();
    const isSorted = (v: string[]) => JSON.stringify(v) === JSON.stringify([...v].sort((x, y) => x.localeCompare(y)));

    await assetsPage.sortByCode.click();
    await expect.poll(async () => {
      const c = await assetsPage.getCodes();
      return isSorted(c) || isSorted([...c].reverse());
    }).toBe(true);
    const first = await assetsPage.getCodes();

    await assetsPage.sortByCode.click();
    await expect.poll(() => assetsPage.getCodes()).toEqual([...first].reverse());
  });
});

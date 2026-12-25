/**
 * @regression @assets
 * Tests de regresión para el Inventario de Activos.
 * Ruta: /esgsi/asset-inventory/
 *
 * Columnas reales de la tabla: Código | Nombre | Tipo | Propietario | Grupo | C | I | A | Criticidad | Acciones
 * Botones: "Agregar activo", "Importar Excel", "Exportar Excel", "Configurar flujo"
 */
import { test, expect } from '../../fixtures/auth.fixture';

test.describe('US-001 · Gestionar activos (RF-001) @regression @assets', { tag: '@US-001' }, () => {

  test.beforeEach(async ({ assetsPage }) => {
    await assetsPage.goto();
  });

  test('Dado un administrador autenticado, cuando abre el inventario, entonces ve la tabla con los activos registrados', async ({ assetsPage }) => {
    await expect(assetsPage.tableRows.first()).toBeVisible({ timeout: 15_000 });
  });

  test('Dado un administrador autenticado, cuando abre el inventario, entonces dispone de las acciones Agregar, Importar y Exportar', async ({ assetsPage }) => {
    await expect(assetsPage.addAssetBtn).toBeVisible();
    await expect(assetsPage.importExcelBtn).toBeVisible();
    await expect(assetsPage.exportExcelBtn).toBeVisible();
  });

  test('Dado un administrador autenticado, cuando abre el inventario, entonces puede alternar entre activos vigentes y no vigentes', async ({ assetsPage }) => {
    await expect(assetsPage.activeTab).toBeVisible();
    await expect(assetsPage.deletedTab).toBeVisible();
  });

  test('Dado un inventario con activos, cuando se busca un activo por nombre, entonces la tabla muestra solo los activos que coinciden', async ({ assetsPage }) => {
    const rowsBefore = await assetsPage.getRowCount();
    expect(rowsBefore).toBeGreaterThan(1);

    await assetsPage.searchAsset('Política');
    // Debe quedar al menos una fila, menos que antes, y todas deben contener el término buscado
    await expect.poll(() => assetsPage.getRowCount()).toBeLessThan(rowsBefore);
    const rows = await assetsPage.tableRows.allTextContents();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row.toLowerCase()).toContain('política');
  });

  test('Dada una búsqueda aplicada, cuando se limpia, entonces se restauran todos los activos', async ({ assetsPage }) => {
    const rowsBefore = await assetsPage.getRowCount();
    await assetsPage.searchAsset('xxxxxxxinexistente');
    await expect.poll(() => assetsPage.getRowCount()).toBe(0);
    await assetsPage.searchAsset('');
    await expect.poll(() => assetsPage.getRowCount()).toBe(rowsBefore);
  });

  test('Dado un inventario con activos dados de baja, cuando se abre "No Vigentes", entonces se listan esos activos y su cantidad coincide con la pestaña', async ({ assetsPage }) => {
    const activeRows = await assetsPage.tableRows.allTextContents();
    // El número entre paréntesis de la pestaña debe coincidir con las filas que se listan
    const label = (await assetsPage.deletedTab.textContent()) ?? '';
    const expected = Number(label.match(/\((\d+)\)/)?.[1]);
    await assetsPage.switchToDeleted();
    await expect.poll(() => assetsPage.getRowCount()).toBe(expected);
    expect(await assetsPage.tableRows.allTextContents()).not.toEqual(activeRows);
  });

  test('Dado un administrador autenticado, cuando agrega un activo, entonces el activo nuevo queda registrado en el inventario', async ({ assetsPage }) => {
    const rowsBefore = await assetsPage.getRowCount();
    const name = `Activo QA ${Date.now()}`;
    await assetsPage.createAsset(name);   // falla si el formulario no se abre
    await expect(assetsPage.assetDialog).toBeHidden();
    await expect.poll(() => assetsPage.getRowCount()).toBe(rowsBefore + 1);
    await expect(assetsPage.tableRows.filter({ hasText: name })).toHaveCount(1);
  });

  test('Dado un inventario de activos, cuando se revisa la tabla, entonces muestra la clasificación del activo (nombre, tipo y criticidad)', async ({ assetsPage }) => {
    const headers = await assetsPage.getTableHeaders();
    expect(headers.some(h => h.includes('Nombre'))).toBe(true);
    expect(headers.some(h => h.includes('Tipo'))).toBe(true);
    expect(headers.some(h => h.includes('Criticidad'))).toBe(true);
  });

  test('Dado un inventario de activos, cuando se ordena por Código, entonces la tabla se ordena y un segundo clic invierte el orden', async ({ assetsPage }) => {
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

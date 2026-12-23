/**
 * @regression @approval
 * Tests de regresión para el Flujo de Aprobación Documental.
 * Rutas:
 *   Bandeja entrada:     /esgsi/doc-flow/inbox/
 *   Mis documentos:      /esgsi/doc-flow/my-documents/
 *   Documentos vigentes: /esgsi/doc-flow/current-documents/
 *   Crear documentos:    /esgsi/doc-flow/create/
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { expectNoServerError, expectTableHasRows } from '../../helpers/pageHealth';

test.describe('Flujo de Aprobación Documental @regression @approval', () => {

  test('la bandeja de entrada carga sin errores', async ({ approvalFlowPage, page }) => {
    await approvalFlowPage.gotoInbox();
    expect(page.url()).toContain('/esgsi/doc-flow/inbox/');
    await expectNoServerError(page);
    // O hay documentos pendientes, o se informa que la bandeja está vacía
    await expect.poll(async () =>
      (await approvalFlowPage.getInboxCount()) > 0 || (await approvalFlowPage.emptyInboxMsg.first().isVisible()),
    ).toBe(true);
  });

  test('"Mis documentos" carga correctamente', async ({ approvalFlowPage, page }) => {
    await approvalFlowPage.gotoMyDocuments();
    expect(page.url()).toContain('/esgsi/doc-flow/my-documents/');
    await expectNoServerError(page);
    await expectTableHasRows(page);
  });

  test('"Documentos vigentes" carga correctamente', async ({ approvalFlowPage, page }) => {
    await approvalFlowPage.gotoCurrentDocuments();
    expect(page.url()).toContain('/esgsi/doc-flow/current-documents/');
    await expectNoServerError(page);
    await expectTableHasRows(page);
  });

  test('los documentos vigentes tienen badge "Publicado"', async ({ approvalFlowPage, page }) => {
    await approvalFlowPage.gotoCurrentDocuments();
    await expectNoServerError(page);
    await expectTableHasRows(page);
    // Todas las filas de "Documentos vigentes" deben estar en estado Publicado
    const rows = await approvalFlowPage.inboxItems.allTextContents();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toContain('Publicado');
  });

  test('la sección "Crear documentos" tiene acceso', async ({ page }) => {
    await page.goto('/esgsi/doc-flow/create/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/doc-flow/create/');
    await expectNoServerError(page);
  });

  test('la sección de configuración de flujo es accesible', async ({ page }) => {
    await page.goto('/esgsi/doc-flow/configuration/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/doc-flow/configuration/');
    await expectNoServerError(page);
  });

  test('la sección de edición de documentos es accesible', async ({ page }) => {
    await page.goto('/esgsi/doc-flow/edition/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/doc-flow/edition/');
    await expectNoServerError(page);
  });

  test('la sección de grupos de documentos es accesible', async ({ page }) => {
    await page.goto('/esgsi/doc-flow/groups/');
    await page.waitForLoadState('networkidle');
    expect(page.url()).toContain('/esgsi/doc-flow/groups/');
    await expectNoServerError(page);
  });
});

/**
 * @regression @approval
 * Regresión del Flujo de Aprobación Documental.
 * Las tres pantallas con contenido propio (bandeja, mis documentos, vigentes) lo comprueban;
 * las demás secciones se verifican por carga.
 */
import { test, expect } from '../../fixtures/auth.fixture';

test.describe('US-006 · Versionado y aprobación de documentos (RF-006) @regression @approval', { tag: '@US-006' }, () => {

  test('Dado un aprobador autenticado, cuando abre su bandeja, entonces ve los documentos pendientes o un aviso de bandeja vacía', async ({ approvalFlowPage }) => {
    await approvalFlowPage.gotoInbox();
    await approvalFlowPage.expectOnRoute(approvalFlowPage.urls.inbox);
    await approvalFlowPage.expectNoServerError();
    await expect.poll(async () =>
      (await approvalFlowPage.getInboxCount()) > 0 || (await approvalFlowPage.emptyInboxMsg.first().isVisible()),
    ).toBe(true);
  });

  test('Dado un autor autenticado, cuando abre "Mis documentos", entonces ve los documentos que creó', async ({ approvalFlowPage }) => {
    await approvalFlowPage.gotoMyDocuments();
    await approvalFlowPage.expectOnRoute(approvalFlowPage.urls.myDocuments);
    await approvalFlowPage.expectNoServerError();
    await approvalFlowPage.expectTableHasRows();
  });

  test('Dado un usuario autenticado, cuando abre "Documentos vigentes", entonces todos los documentos listados figuran como Publicado', async ({ approvalFlowPage }) => {
    await approvalFlowPage.gotoCurrentDocuments();
    await approvalFlowPage.expectOnRoute(approvalFlowPage.urls.current);
    await approvalFlowPage.expectNoServerError();
    await approvalFlowPage.expectTableHasRows();
    const rows = await approvalFlowPage.inboxItems.allTextContents();
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toContain('Publicado');
  });

  const sections = [
    ['Dado un usuario autorizado, cuando abre "Crear documentos", entonces puede iniciar un documento nuevo', 'create'],
    ['Dado un usuario autorizado, cuando abre la configuración del flujo, entonces la sección está disponible', 'configuration'],
    ['Dado un usuario autorizado, cuando abre la edición de documentos, entonces la sección está disponible', 'edition'],
    ['Dado un usuario autorizado, cuando abre los grupos de documentos, entonces la sección está disponible', 'groups'],
  ] as const;
  for (const [title, key] of sections) {
    test(title, async ({ approvalFlowPage }) => {
      await approvalFlowPage.openModule(approvalFlowPage.urls[key]);
    });
  }
});

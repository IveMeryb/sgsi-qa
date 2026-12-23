import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * DocumentsPage — Flujo Documental (Doc-Flow)
 *
 * Rutas (inspeccionadas mayo 2026):
 *   Crear documentos:   /esgsi/doc-flow/create/
 *   Edición:            /esgsi/doc-flow/edition/
 *   Grupos:             /esgsi/doc-flow/groups/
 *   Configuración:      /esgsi/doc-flow/configuration/
 *   Bandeja de entrada: /esgsi/doc-flow/inbox/
 *   Mis documentos:     /esgsi/doc-flow/my-documents/
 *   Documentos vigentes:/esgsi/doc-flow/current-documents/
 */
export class DocumentsPage extends BasePage {
  readonly urls = {
    create:   '/esgsi/doc-flow/create/',
    edition:  '/esgsi/doc-flow/edition/',
    groups:   '/esgsi/doc-flow/groups/',
    config:   '/esgsi/doc-flow/configuration/',
    inbox:    '/esgsi/doc-flow/inbox/',
    myDocs:   '/esgsi/doc-flow/my-documents/',
    current:  '/esgsi/doc-flow/current-documents/',
  } as const;

  // ── Tabla de documentos ───────────────────────────────────────────────
  readonly tableRows: Locator;
  readonly searchInput: Locator;

  // ── Acciones principales ──────────────────────────────────────────────
  readonly createDocBtn: Locator;
  readonly newVersionBtn: Locator;

  // ── Estados de documento ──────────────────────────────────────────────
  readonly publishedBadge: Locator;
  readonly draftBadge: Locator;
  readonly pendingBadge: Locator;

  // ── Versioning table columns ──────────────────────────────────────────
  readonly versionTable: Locator;

  constructor(page: Page) {
    super(page);

    this.tableRows = page.locator('table tbody tr, [role="row"]:not([role="columnheader"])');
    this.searchInput = page.locator('input[placeholder*="Buscar"]');

    this.createDocBtn = page.locator('button', { hasText: /Crear|Nuevo documento/i });
    this.newVersionBtn = page.locator('button', { hasText: /Nueva versión/i });

    this.publishedBadge = page.locator('button, span', { hasText: 'Publicado' });
    this.draftBadge = page.locator('button, span', { hasText: /Borrador|Draft/i });
    this.pendingBadge = page.locator('button, span', { hasText: /Pendiente|En revisión/i });

    this.versionTable = page.locator('table').filter({ hasText: /Versión|Fecha|Responsable/i });
  }

  async gotoCreate(): Promise<void> {
    await this.page.goto(this.urls.create);
    await this.waitForLoad();
  }

  async gotoInbox(): Promise<void> {
    await this.page.goto(this.urls.inbox);
    await this.waitForLoad();
  }

  async gotoMyDocuments(): Promise<void> {
    await this.page.goto(this.urls.myDocs);
    await this.waitForLoad();
  }

  async gotoCurrentDocuments(): Promise<void> {
    await this.page.goto(this.urls.current);
    await this.waitForLoad();
  }

  async getRowCount(): Promise<number> {
    return this.tableRows.count();
  }

  async searchDocument(term: string): Promise<void> {
    await this.searchInput.fill(term);
    // Espera por condición (valor aplicado y red en reposo), no un tiempo fijo
    await expect(this.searchInput).toHaveValue(term);
    await this.page.waitForLoadState('networkidle');
  }
}

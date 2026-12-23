import { type Page, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * ApprovalFlowPage — Bandeja de entrada del flujo de aprobación
 *
 * Ruta principal: /esgsi/doc-flow/inbox/
 *
 * El flujo de aprobación en SGSI ocurre dentro del Flujo Documental.
 * La bandeja de entrada muestra documentos pendientes de revisión/aprobación.
 */
export class ApprovalFlowPage extends BasePage {
  readonly urls = {
    inbox:       '/esgsi/doc-flow/inbox/',
    myDocuments: '/esgsi/doc-flow/my-documents/',
    current:     '/esgsi/doc-flow/current-documents/',
    edition:     '/esgsi/doc-flow/edition/',
    create:      '/esgsi/doc-flow/create/',
    configuration: '/esgsi/doc-flow/configuration/',
    groups:      '/esgsi/doc-flow/groups/',
  } as const;

  // ── Bandeja de entrada ────────────────────────────────────────────────
  readonly inboxItems: Locator;
  readonly emptyInboxMsg: Locator;

  // ── Acciones sobre documentos pendientes ──────────────────────────────
  readonly approveBtn: Locator;
  readonly rejectBtn: Locator;
  readonly reviewBtn: Locator;
  readonly commentInput: Locator;
  readonly confirmActionBtn: Locator;

  // ── Estado de versiones ───────────────────────────────────────────────
  readonly publishedBadge: Locator;
  readonly pendingBadge: Locator;
  readonly rejectedBadge: Locator;
  readonly versionTable: Locator;

  constructor(page: Page) {
    super(page);

    this.inboxItems = page.locator('table tbody tr, [role="row"]:not([role="columnheader"])');
    this.emptyInboxMsg = page.locator('text=/Sin elementos|Bandeja vacía|No hay/i');

    this.approveBtn = page.locator('button', { hasText: /Aprobar|Publicar/i });
    this.rejectBtn = page.locator('button', { hasText: /Rechazar/i });
    this.reviewBtn = page.locator('button', { hasText: /Revisar|Ver/i }).first();
    this.commentInput = page.locator('textarea[placeholder*="comentario"], textarea[placeholder*="Comentario"]');
    this.confirmActionBtn = page.locator('[role="dialog"] button', { hasText: /Confirmar|Aceptar|Sí/i });

    this.publishedBadge = page.locator('button, span, td', { hasText: 'Publicado' });
    this.pendingBadge = page.locator('button, span, td', { hasText: /Pendiente|En revisión/i });
    this.rejectedBadge = page.locator('button, span, td', { hasText: /Rechazado/i });

    this.versionTable = page.locator('table').filter({ hasText: /Versión|Fecha|Estado/i });
  }

  async gotoInbox(): Promise<void> {
    await this.page.goto(this.urls.inbox);
    await this.waitForLoad();
  }

  async gotoMyDocuments(): Promise<void> {
    await this.page.goto(this.urls.myDocuments);
    await this.waitForLoad();
  }

  async gotoCurrentDocuments(): Promise<void> {
    await this.page.goto(this.urls.current);
    await this.waitForLoad();
  }

  /** Retorna el número de items en la bandeja */
  async getInboxCount(): Promise<number> {
    return this.inboxItems.count();
  }

  /** Aprueba el primer documento pendiente en la bandeja */
  async approveFirstItem(): Promise<void> {
    await this.approveBtn.first().click();
    const dialog = this.page.locator('[role="dialog"]');
    if (await dialog.isVisible({ timeout: 3_000 })) {
      await this.confirmActionBtn.click();
    }
    await this.waitForLoad();
  }

  /** Rechaza el primer documento con un comentario */
  async rejectFirstItemWithComment(comment: string): Promise<void> {
    await this.rejectBtn.first().click();
    const dialog = this.page.locator('[role="dialog"]');
    if (await dialog.isVisible({ timeout: 3_000 })) {
      if (await this.commentInput.isVisible({ timeout: 2_000 })) {
        await this.commentInput.fill(comment);
      }
      await this.confirmActionBtn.click();
    }
    await this.waitForLoad();
  }
}

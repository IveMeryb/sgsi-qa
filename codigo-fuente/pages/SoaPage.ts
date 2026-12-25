import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * SoaPage — Page Object para el módulo "Controles y SoA"
 *
 * Rutas:
 *   Declaración de Aplicabilidad: /esgsi/soa-controls/applicability-statement/
 *   Vínculo de Controles:         /esgsi/soa-controls/risk-control-linkage/
 *
 * Estructura UI real (observada 23-Jun-2026):
 *   - Barra de progreso: "Ha completado X de 93 controles"
 *   - Filtros: Todos / Aplica / No aplica  |  Todos / Incompletos (N) / Revisados
 *   - Tabs de grupos: TODOS LOS GRUPOS, GOBIERNO Y DIRECCIÓN, CONTROL DE ACCESOS…
 *   - Cards de control (A.5.xx, A.6.x, etc.):
 *       [Código]  [Categoría]  [Prioridad]  Aplica ✓ / Justificado
 *       [Título] [Descripción]
 *       Botones:  [Aplica]  [No aplica]  [✏ Completar]
 *   - Modal "Completar control A.X.XX":
 *       - Justificación técnica * (textarea, mín 3 palabras)
 *       - Razones de selección * (checkboxes: Requisito legal, Requisito del negocio,
 *                                              Obligación contractual, Evaluación de riesgos)
 *       - Implementación (toggle: Implementado / Pendiente)
 *       - Alcance de gobernanza (textarea)
 *       - Políticas de gobernanza (selector)
 *       - Responsable de remediación (selector de persona)
 *       - Notas de remediación (textarea)
 *       - [Cerrar]  [Guardar borrador]
 *   - Footer página: [Generar según contexto]  [Guardar Borrador]  [Ir a Configuración]
 */

/** Campos que acepta el modal "Completar control" */
export interface SoaControlModalData {
  justification: string;
  /** Debe seleccionarse al menos uno */
  reasons: Array<'Requisito legal' | 'Requisito del negocio' | 'Obligación contractual' | 'Evaluación de riesgos'>;
  implementation: 'Implementado' | 'Pendiente';
  governanceScope?: string;
  remediationNotes?: string;
}

/** Resultado de completar los controles */
export interface SoaFillResult {
  totalFound: number;
  completed: number;
  skipped: number;
  errors: Array<{ control: string; error: string }>;
}

// ── Razones disponibles en la UI ────────────────────────────────────────
export const SOA_REASONS = ['Requisito legal', 'Requisito del negocio', 'Obligación contractual', 'Evaluación de riesgos'] as const;

export class SoaPage extends BasePage {
  readonly urls = {
    applicability: '/esgsi/soa-controls/applicability-statement/',
    riskLinkage:   '/esgsi/soa-controls/risk-control-linkage/',
  } as const;

  // ── Página principal ──────────────────────────────────────────────────

  /** La SoA lista controles del Anexo A de ISO/IEC 27001 (códigos del tipo A.5.1) */
  async expectControlCodesListed(): Promise<void> {
    await this.expectTableHasRows();
    await expect(this.page.locator('table tbody')).toContainText(/A\.\d+\.\d+/);
  }

  /** Encabezado "Progreso de la SOA" */
  readonly progressHeading: Locator;

  /** Texto "Ha completado X de Y controles" */
  readonly progressText: Locator;

  /** Todos los cards de control visibles */
  readonly controlCards: Locator;

  /** Filtro "Incompletos" para mostrar solo controles sin completar */
  readonly filterIncompletes: Locator;

  /** Filtro "Todos" (aplicabilidad) */
  readonly filterAll: Locator;

  /** Tab "TODOS LOS GRUPOS" */
  readonly tabAllGroups: Locator;

  /** Botón global "Guardar Borrador" (footer) */
  readonly saveDraftBtn: Locator;

  /** Botón global "Generar según contexto" (AI) */
  readonly generateBtn: Locator;

  /** Botón global "Ir a Configuración" */
  readonly configBtn: Locator;

  // ── Modal "Completar control" ─────────────────────────────────────────

  /** El propio diálogo del modal */
  readonly modal: Locator;

  /** Título del modal (contiene el código del control) */
  readonly modalTitle: Locator;

  /** Textarea justificación técnica */
  readonly modalJustification: Locator;

  /** Mensaje de validación de la justificación */
  readonly modalJustificationHint: Locator;

  /** Checkbox "Requisito legal" */
  readonly modalReasonLegal: Locator;

  /** Checkbox "Requisito del negocio" */
  readonly modalReasonBusiness: Locator;

  /** Checkbox "Obligación contractual" */
  readonly modalReasonContractual: Locator;

  /** Checkbox "Evaluación de riesgos" */
  readonly modalReasonRisk: Locator;

  /** Botón "Implementado" */
  readonly modalImplImplementado: Locator;

  /** Botón "Pendiente" */
  readonly modalImplPendiente: Locator;

  /** Textarea alcance de gobernanza */
  readonly modalGovernanceScope: Locator;

  /** Textarea notas de remediación */
  readonly modalRemediationNotes: Locator;

  /** Botón "Guardar borrador" dentro del modal */
  readonly modalSaveBtn: Locator;

  /** Botón "Cerrar" dentro del modal */
  readonly modalCloseBtn: Locator;

  constructor(page: Page) {
    super(page);

    // ── Página ────────────────────────────────────────────────────────
    this.progressHeading = page.locator('h1, h2, h3').filter({ hasText: /progreso.*soa/i }).first();
    this.progressText    = page.locator('text=/Ha completado/i').first();
    this.controlCards    = page.locator('[class*="card"], [class*="control-item"], article').filter({
      has: page.locator('button', { hasText: /completar/i }),
    });
    this.filterIncompletes = page.locator('button').filter({ hasText: /incompletos/i }).first();
    this.filterAll         = page.locator('button').filter({ hasText: /^todos$/i }).first();
    this.tabAllGroups      = page.locator('button').filter({ hasText: /todos\s*los\s*grupos/i }).first();
    this.saveDraftBtn      = page.locator('button').filter({ hasText: /guardar\s*borrador|an[aá]lisis completado/i }).last();
    this.generateBtn       = page.locator('button').filter({ hasText: /generar\s*seg[uú]n\s*contexto/i }).first();
    this.configBtn         = page.locator('button').filter({ hasText: /ir\s*a\s*configuraci[oó]n/i }).first();

    // ── Modal ─────────────────────────────────────────────────────────
    this.modal               = page.getByRole('dialog').filter({ has: page.locator('text=/Completar control/i') });
    this.modalTitle          = this.modal.locator('h2, h3, h4').filter({ hasText: /Completar control/i }).first();
    this.modalJustification  = this.modal.locator('textarea').first();
    this.modalJustificationHint = this.modal.locator('text=/Justificaci[oó]n v[aá]lida/i').first();
    this.modalReasonLegal       = this.modal.locator('input[type="checkbox"]').filter({ has: page.locator('text=/Requisito legal/i') })
                                    .or(this.modal.locator('label').filter({ hasText: /Requisito legal/i }).locator('input[type="checkbox"]'));
    this.modalReasonBusiness    = this.modal.locator('label').filter({ hasText: /Requisito del negocio/i }).locator('input[type="checkbox"]');
    this.modalReasonContractual = this.modal.locator('label').filter({ hasText: /Obligaci[oó]n contractual/i }).locator('input[type="checkbox"]');
    this.modalReasonRisk        = this.modal.locator('label').filter({ hasText: /Evaluaci[oó]n de riesgos/i }).locator('input[type="checkbox"]');
    this.modalImplImplementado  = this.modal.locator('button').filter({ hasText: /^Implementado$/i });
    this.modalImplPendiente     = this.modal.locator('button').filter({ hasText: /^Pendiente$/i });
    this.modalGovernanceScope   = this.modal.locator('textarea').nth(1);
    this.modalRemediationNotes  = this.modal.locator('textarea').last();
    this.modalSaveBtn           = this.modal.locator('button').filter({ hasText: /guardar\s*borrador/i });
    this.modalCloseBtn          = this.modal.locator('button').filter({ hasText: /^cerrar$/i });
  }

  // ── Navegación ────────────────────────────────────────────────────────

  override async goto(): Promise<void> {
    await this.navigate(this.urls.applicability);
  }

  /** Cantidad de controles incompletos según el filtro UI */
  async getIncompleteCount(): Promise<number> {
    const text = await this.filterIncompletes.textContent().catch(() => '');
    const match = (text ?? '').match(/Incompletos\s*\((\d+)\)/i);
    return match ? parseInt(match[1], 10) : 0;
  }

  override async waitForLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    await expect(this.progressText.or(this.progressHeading)).toBeVisible({ timeout: 15_000 });
  }

  async gotoRiskLinkage(): Promise<void> {
    await this.navigate(this.urls.riskLinkage);
  }

  // ── Filtros ───────────────────────────────────────────────────────────

  /** Activa el filtro "Incompletos" para mostrar solo controles sin completar */
  async showIncompletes(): Promise<void> {
    await this.filterIncompletes.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(500);
  }

  /** Muestra todos los grupos (quita filtro de categoría) */
  async showAllGroups(): Promise<void> {
    const visible = await this.tabAllGroups.isVisible({ timeout: 3_000 }).catch(() => false);
    if (visible) {
      await this.tabAllGroups.click();
      await this.page.waitForTimeout(300);
    }
  }

  // ── Interacción con cards ─────────────────────────────────────────────

  /**
   * Obtiene el número de controles visibles en la página actual.
   */
  async getVisibleControlCount(): Promise<number> {
    // Los cards siempre tienen un botón "Completar"
    return await this.page.locator('button', { hasText: /completar/i }).count();
  }

  /**
   * Lee el progreso actual: { completed, total }
   */
  async getProgress(): Promise<{ completed: number; total: number }> {
    const body = await this.page.locator('main').innerText().catch(() => '');
    const match = body.match(/Ha completado\s+(\d+)\s+de\s+(\d+)/i)
      ?? (await this.progressText.textContent().catch(() => ''))?.match(/(\d+)\s*de\s*(\d+)/);
    if (match) {
      return { completed: parseInt(match[1], 10), total: parseInt(match[2], 10) };
    }
    return { completed: 0, total: 93 };
  }

  /**
   * Marca el n-ésimo control (0-based) como "Aplica" si no lo está ya.
   */
  async setAppliesOnCard(cardIndex: number): Promise<void> {
    const applyBtn = this.page.locator('button', { hasText: /^Aplica$/ }).nth(cardIndex);
    await applyBtn.scrollIntoViewIfNeeded();

    // Solo clicar si no está ya marcado (estado activo tiene clase distinta o aria-pressed)
    const isActive = await applyBtn.evaluate(el => {
      return el.classList.toString().includes('active') ||
             el.getAttribute('aria-pressed') === 'true' ||
             el.classList.toString().includes('primary') ||
             el.classList.toString().includes('selected') ||
             getComputedStyle(el).backgroundColor !== 'rgb(255, 255, 255)';
    }).catch(() => false);

    if (!isActive) {
      await applyBtn.click();
      await this.page.waitForTimeout(200);
    }
  }

  /**
   * Hace clic en el botón "Completar" del n-ésimo control (0-based).
   * Espera a que el modal se abra.
   */
  async openCompleteModal(cardIndex: number): Promise<string> {
    const completeBtn = this.page.locator('button', { hasText: /completar/i }).nth(cardIndex);
    await completeBtn.scrollIntoViewIfNeeded();
    await completeBtn.click();

    // Esperar que el modal aparezca
    await this.modal.waitFor({ state: 'visible', timeout: 8_000 });
    await this.page.waitForTimeout(300);

    // Retornar el código del control que se está completando
    const title = await this.modalTitle.textContent().catch(() => '') ?? '';
    return title.replace(/Completar control\s*/i, '').trim();
  }

  // ── Llenado del modal ─────────────────────────────────────────────────

  /**
   * Llena todos los campos del modal con los datos proporcionados.
   * Maneja gracefully los campos que no están disponibles o son complejos.
   */
  async fillModal(data: SoaControlModalData): Promise<void> {
    // 1. Justificación técnica
    await this._fillJustification(data.justification);

    // 2. Razones de selección (checkboxes)
    await this._selectReasons(data.reasons);

    // 3. Implementación
    await this._setImplementation(data.implementation);

    // 4. Alcance de gobernanza (si hay texto y el campo existe)
    if (data.governanceScope) {
      await this._fillGovernanceScope(data.governanceScope);
    }

    // 5. Notas de remediación (si hay texto y el campo existe)
    if (data.remediationNotes) {
      await this._fillRemediationNotes(data.remediationNotes);
    }
  }

  /**
   * Guarda el borrador del modal y espera a que se cierre.
   */
  async saveModal(): Promise<void> {
    await this.modalSaveBtn.scrollIntoViewIfNeeded();
    await this.modalSaveBtn.click();
    await this.modal.waitFor({ state: 'hidden', timeout: 10_000 });
    await this.page.waitForTimeout(400);
  }

  /**
   * Cierra el modal sin guardar.
   */
  async closeModal(): Promise<void> {
    await this.modalCloseBtn.click();
    await this.modal.waitFor({ state: 'hidden', timeout: 5_000 });
  }

  // ── Flujo completo: completar todos los controles ─────────────────────

  /**
   * Automatiza el llenado de TODOS los controles visibles.
   *
   * Para cada control:
   *   1. Marca "Aplica"
   *   2. Abre el modal "Completar"
   *   3. Llena los campos requeridos
   *   4. Guarda borrador del modal
   *
   * Al final hace clic en "Guardar Borrador" global.
   *
   * @param data           Datos por defecto para el modal
   * @param maxControls    Límite de controles a procesar (default: todos)
   * @param skipApply      Si true, no intenta cambiar el estado de aplicabilidad
   */
  async fillAllVisibleControls(
    data: SoaControlModalData,
    maxControls = 9999,
    skipApply = false
  ): Promise<SoaFillResult> {
    const result: SoaFillResult = {
      totalFound: 0,
      completed: 0,
      skipped: 0,
      errors: [],
    };

    // Contar controles disponibles
    result.totalFound = Math.min(await this.getVisibleControlCount(), maxControls);
    console.log(`[SOA] Controles a procesar: ${result.totalFound}`);

    // Procesar uno por uno (no en paralelo — el modal es modal)
    for (let i = 0; i < result.totalFound; i++) {
      let controlCode = `Control[${i}]`;
      try {
        // Marcar como "Aplica" en el card
        if (!skipApply) {
          await this.setAppliesOnCard(i);
        }

        // Abrir modal
        controlCode = await this.openCompleteModal(i);
        console.log(`[SOA] (${i + 1}/${result.totalFound}) Completando ${controlCode}...`);

        // Llenar modal
        await this.fillModal(data);

        // Guardar borrador del modal
        await this.saveModal();

        result.completed++;
        console.log(`[SOA] ✓ ${controlCode} guardado`);

      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        result.errors.push({ control: controlCode, error: msg });
        result.skipped++;
        console.warn(`[SOA] ✗ ${controlCode} falló: ${msg}`);

        // Intentar cerrar el modal si quedó abierto
        const modalOpen = await this.modal.isVisible({ timeout: 1_000 }).catch(() => false);
        if (modalOpen) {
          await this.closeModal().catch(() => {});
        }
      }
    }

    return result;
  }

  // ── Guardar borrador global ───────────────────────────────────────────

  /** Hace clic en "Guardar Borrador" global (footer de la página) */
  async saveDraft(): Promise<void> {
    await this.saveDraftBtn.scrollIntoViewIfNeeded();
    await this.saveDraftBtn.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1_000);
  }

  // ── Helpers privados ──────────────────────────────────────────────────

  private async _fillJustification(text: string): Promise<void> {
    await this.modalJustification.waitFor({ state: 'visible', timeout: 5_000 });
    await this.modalJustification.click();
    await this.modalJustification.fill(text);
    await this.page.waitForTimeout(200);

    // Verificar que la justificación es válida (mínimo 3 palabras)
    const hint = await this.modalJustificationHint.isVisible({ timeout: 2_000 }).catch(() => false);
    if (hint) {
      console.log(`[SOA Modal] Justificación válida ✓`);
    }
  }

  private async _selectReasons(reasons: SoaControlModalData['reasons']): Promise<void> {
    const reasonMap: Record<string, Locator> = {
      'Requisito legal':         this.modalReasonLegal,
      'Requisito del negocio':   this.modalReasonBusiness,
      'Obligación contractual':  this.modalReasonContractual,
      'Evaluación de riesgos':   this.modalReasonRisk,
    };

    for (const reason of reasons) {
      const locator = reasonMap[reason];
      if (!locator) continue;

      // Intentar con locator directo o buscando el checkbox dentro del label
      try {
        const checkbox = await locator.isVisible({ timeout: 2_000 }).catch(() => false)
          ? locator
          : this.modal.locator(`label:has-text("${reason}") input[type="checkbox"]`);

        const visible = await checkbox.isVisible({ timeout: 2_000 }).catch(() => false);
        if (!visible) {
          // Intentar hacer clic en el label directamente
          const label = this.modal.locator('label').filter({ hasText: reason });
          const labelVisible = await label.isVisible({ timeout: 1_000 }).catch(() => false);
          if (labelVisible) await label.click();
          continue;
        }

        const checked = await checkbox.isChecked().catch(() => false);
        if (!checked) {
          await checkbox.click({ force: true });
          await this.page.waitForTimeout(100);
        }
      } catch {
        // Fallback: clic en el label
        const label = this.modal.locator('label').filter({ hasText: reason });
        await label.click({ force: true }).catch(() => {});
      }
    }
  }

  private async _setImplementation(state: 'Implementado' | 'Pendiente'): Promise<void> {
    const btn = state === 'Implementado' ? this.modalImplImplementado : this.modalImplPendiente;
    const visible = await btn.isVisible({ timeout: 2_000 }).catch(() => false);
    if (visible) {
      await btn.click({ force: true });
      await this.page.waitForTimeout(100);
    }
  }

  private async _fillGovernanceScope(text: string): Promise<void> {
    // El textarea de alcance de gobernanza es el segundo textarea del modal
    const textareas = this.modal.locator('textarea');
    const count = await textareas.count();
    if (count >= 2) {
      const second = textareas.nth(1);
      const visible = await second.isVisible({ timeout: 1_000 }).catch(() => false);
      if (visible) {
        await second.fill(text);
      }
    }
  }

  private async _fillRemediationNotes(text: string): Promise<void> {
    const textareas = this.modal.locator('textarea');
    const count = await textareas.count();
    if (count >= 3) {
      const last = textareas.last();
      const visible = await last.isVisible({ timeout: 1_000 }).catch(() => false);
      if (visible) {
        await last.fill(text);
      }
    }
  }
}

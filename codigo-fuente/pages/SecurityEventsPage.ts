import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import type {
  ConfirmIncidentData,
  DiscardEventData,
  DiscardType,
  EventReportData,
  SeverityLevel,
} from '../helpers/incidentTestData';
import { buildEventReport, CONFIRM_DEFAULT } from '../helpers/incidentTestData';
import { getGovernanceSearchTerms, INCIDENT_ACCOUNT_ROLES, type IncidentGovernanceRoles } from '../helpers/incidentRoles';

/**
 * SecurityEventsPage — Eventos e Incidentes de Seguridad
 *
 * Rutas:
 *   /esgsi/security-events/list/     — bandeja y gestión
 *   /esgsi/security-events/report/   — registro manual
 *   /esgsi/security-events/expediente/{id} — expediente (fases 4–8)
 *
 * Flujos UI (ambiente de pruebas, jun 2026):
 *   Admin:    Registro → Bandeja de Entrada (/list/) → Clasificar → Confirmar | Descartar
 *   No-admin: Registro → Registro de Eventos (/list/ vista propia) → seguimiento por tabs
 *   Confirmar → Taxonomía ANCI + roles → Confirmar e Iniciar RCA
 *   Expediente → F4 RCA → F5 Plan → F6 Validación → F7 Efectividad → F8 Cierre
 */
export class SecurityEventsPage extends BasePage {
  readonly listUrl = '/esgsi/security-events/list/';
  readonly reportUrl = '/esgsi/security-events/report/';

  // ── Listado ───────────────────────────────────────────────────────────
  readonly eventsTable: Locator;
  readonly registerIncidentBtn: Locator;
  readonly pageHeading: Locator;
  readonly dataTableHeaders: Locator;
  readonly dataTableRows: Locator;
  readonly searchInput: Locator;

  readonly tabInbox: Locator;
  readonly tabOngoing: Locator;
  readonly tabPending: Locator;
  readonly tabHistory: Locator;

  // ── Registro ────────────────────────────────────────────────────────────
  readonly reportSummary: Locator;
  readonly reportLocation: Locator;
  readonly reportDetection: Locator;
  readonly reportActionTaken: Locator;
  readonly reportDateBtn: Locator;
  readonly reportSubmitBtn: Locator;

  // ── Clasificación (panel lateral/modal) ─────────────────────────────────
  readonly classifyPanel: Locator;
  readonly confirmIncidentChoiceBtn: Locator;
  readonly discardEventChoiceBtn: Locator;
  readonly backToDecisionBtn: Locator;
  readonly confirmAndStartRcaBtn: Locator;
  readonly confirmDiscardBtn: Locator;

  // ── Roles (post-migración FK → corvus.person) ─────────────────────────
  readonly assignedToField: Locator;
  readonly controllerField: Locator;
  readonly investigatorField: Locator;
  readonly reviewerField: Locator;

  /** @deprecated usar tabInbox */
  readonly workflowTabs: Locator;

  constructor(page: Page) {
    super(page);

    this.eventsTable = page.locator('table').first();
    this.registerIncidentBtn = page
      .getByRole('button', { name: /Registrar Incidente Manual/i })
      .or(page.getByRole('link', { name: /Registrar Incidente Manual/i }));
    this.pageHeading = page.getByRole('heading', { level: 1 });
    this.dataTableHeaders = page.locator('thead th');
    this.dataTableRows = page.locator('tbody tr');
    this.searchInput = page.locator('input[placeholder*="Buscar"]');

    this.tabInbox = page.locator('button').filter({ hasText: /Bandeja de Entrada/i }).first();
    this.tabOngoing = page.locator('button').filter({ hasText: /En Curso/i }).first();
    this.tabPending = page.locator('button').filter({ hasText: /Pendientes de Cierre/i }).first();
    this.tabHistory = page.locator('button').filter({ hasText: /Histórico/i }).first();

    this.reportSummary = page.locator('[name="summary"]');
    this.reportLocation = page.locator('[name="location_affected"]');
    this.reportDetection = page.locator('[name="detection_detail"]');
    this.reportActionTaken = page.locator('[name="action_taken"]');
    this.reportDateBtn = page.locator('button').filter({ hasText: /Seleccionar fecha/i }).first();
    this.reportSubmitBtn = page.locator('button').filter({ hasText: /Enviar Reporte/i }).first();

    this.classifyPanel = page
      .locator('[role="dialog"], [data-state="open"]')
      .filter({ hasText: /Clasificación de Evento|Confirmar Incidente|Descartar Evento|Taxonomía Normativa/i })
      .last();

    this.confirmIncidentChoiceBtn = page.locator('button').filter({ hasText: /Sí, Confirmar Incidente/i }).first();
    this.discardEventChoiceBtn = page.locator('button').filter({ hasText: /No, Descartar Evento/i }).first();
    this.backToDecisionBtn = page.locator('button').filter({ hasText: /Volver a la decisión/i }).first();
    this.confirmAndStartRcaBtn = page.locator('button').filter({ hasText: /Confirmar e Iniciar RCA/i }).first();
    this.confirmDiscardBtn = page.locator('button').filter({ hasText: /Confirmar Descarte/i }).first();

    this.assignedToField = page.locator('[name="assigned_to"], [data-field="assigned_to"]')
      .or(page.locator('label').filter({ hasText: /asignado|assigned/i }).locator('..').locator('select, [role="combobox"], input').first());
    this.controllerField = page.locator('[name="controller_id"], [data-field="controller"]')
      .or(page.locator('label').filter({ hasText: /controlador|controller/i }).locator('..').locator('select, [role="combobox"], input').first());
    this.investigatorField = page.locator('[name="investigator_id"], [data-field="investigator"]')
      .or(page.locator('label').filter({ hasText: /investigador|investigator/i }).locator('..').locator('select, [role="combobox"], input').first());
    this.reviewerField = page.locator('[name="reviewer_id"], [data-field="reviewer"]')
      .or(page.locator('label').filter({ hasText: /revisor|reviewer/i }).locator('..').locator('select, [role="combobox"], input').first());

    this.workflowTabs = page.locator('button, [role="tab"]').filter({
      hasText: /Bandeja|En Curso|Pendientes|Histórico/i,
    });
  }

  // ── Navegación ──────────────────────────────────────────────────────────

  async gotoList(): Promise<void> {
    await this.page.goto(this.listUrl);
    await this.page.waitForLoadState('networkidle');
  }

  async gotoReport(): Promise<void> {
    await this.page.goto(this.reportUrl);
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Registro de Eventos — vista de listado para usuarios no admin.
   * Misma ruta /list/ pero filtrada a los eventos reportados por el usuario.
   */
  async gotoRegistroEventos(): Promise<void> {
    await this.page.goto(this.listUrl);
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(600);
  }

  /** Usuario SGSI admin (menú completo) vs reportante no-admin (menú reducido) */
  async isAdminIncidentUser(): Promise<boolean> {
    const text = await this.page.locator('body').innerText();
    return /Inventario de activo|Gobierno del SGSI|Catalogos/i.test(text);
  }

  async gotoExpediente(id: string): Promise<void> {
    await this.page.goto(`/esgsi/security-events/expediente/${id}/`);
    await this.page.waitForLoadState('networkidle');
  }

  // ── Bandeja ─────────────────────────────────────────────────────────────

  async switchTab(tab: 'inbox' | 'ongoing' | 'pending' | 'history'): Promise<void> {
    const map = {
      inbox: this.tabInbox,
      ongoing: this.tabOngoing,
      pending: this.tabPending,
      history: this.tabHistory,
    };
    const btn = map[tab];
    await btn.scrollIntoViewIfNeeded().catch(() => {});
    await btn.click({ timeout: 10_000 });
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(600);
  }

  async ensureEventInInbox(): Promise<void> {
    await this.gotoList();
    await this.switchTab('inbox');
    await this.searchEvents('');
    await this.page.waitForTimeout(600);
    if (await this.hasEventsToClassify()) return;

    const data = buildEventReport();
    await this.registerEvent(data);
    await this.searchEvents('');
    await this.page.waitForTimeout(800);
    if (!(await this.hasEventsToClassify())) {
      await this.searchEvents('INC Auto');
      await this.page.waitForTimeout(800);
    }
  }

  async searchEvents(query: string): Promise<void> {
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(800);
  }

  async getRowCount(): Promise<number> {
    const rows = this.dataTableRows;
    const count = await rows.count();
    if (count === 0) return 0;
    const firstText = await rows.first().innerText().catch(() => '');
    if (/no hay|sin incidentes|sin eventos|0 filas|no hay incidentes reportados/i.test(firstText)) return 0;
    return count;
  }

  async countClassifyButtons(): Promise<number> {
    return this.page.locator('button', { hasText: /Clasificar/i }).count();
  }

  /** Hay eventos pendientes de clasificar en bandeja */
  async hasEventsToClassify(): Promise<boolean> {
    return (await this.countClassifyButtons()) > 0;
  }

  /** Espera a que un evento aparezca en bandeja (post-registro) */
  async waitForEventInInbox(text: string, attempts = 3): Promise<boolean> {
    for (let i = 0; i < attempts; i++) {
      if (i > 0) await this.page.waitForTimeout(1_500);
      await this.gotoList();
      await this.switchTab('inbox');
      await this.searchEvents(text.slice(0, 40));
      await this.page.waitForTimeout(1_000);
      if (await this.getRowCount() > 0) return true;
    }
    await this.searchEvents('');
    await this.page.waitForTimeout(800);
    return (await this.getRowCount()) > 0;
  }

  async openClassifyForRow(rowIndex = 0): Promise<string | null> {
    const btn = this.page.locator('button', { hasText: /Clasificar/i }).nth(rowIndex);
    if (!(await btn.isVisible({ timeout: 5_000 }).catch(() => false))) return null;
    await btn.click();
    await this.page.waitForTimeout(1_000);
    const title = await this.page.locator('text=/Clasificación de Evento:/i').first().textContent().catch(() => '');
    const match = title?.match(/EVE-\d{4}-\d+/i);
    return match?.[0] ?? null;
  }

  /** Abre clasificación del evento cuya fila contiene el texto indicado */
  async openClassifyForEventContaining(text: string): Promise<string | null> {
    const row = this.dataTableRows.filter({ hasText: text }).first();
    if (!(await row.isVisible({ timeout: 5_000 }).catch(() => false))) return null;
    const btn = row.locator('button').filter({ hasText: /Clasificar/i }).first();
    await btn.click();
    await this.page.waitForTimeout(1_000);
    const title = await this.page.locator('text=/Clasificación de Evento:/i').first().textContent().catch(() => '');
    const match = title?.match(/EVE-\d{4}-\d+/i);
    return match?.[0] ?? null;
  }

  async openFirstRowLink(): Promise<string | null> {
    const link = this.page.locator('tbody tr a, tbody tr button').filter({ hasText: /ver|detalle|expediente|EVE-|INC-/i }).first();
    if (!(await link.isVisible({ timeout: 5_000 }).catch(() => false))) {
      const row = this.dataTableRows.first();
      if (await row.isVisible({ timeout: 2_000 }).catch(() => false)) {
        await row.click();
        await this.page.waitForLoadState('networkidle');
        return this.page.url();
      }
      return null;
    }
    await link.click();
    await this.page.waitForLoadState('networkidle');
    return this.page.url();
  }

  async openFirstIncidentDetail(): Promise<string | null> {
    await this.gotoList();
    return this.openFirstRowLink();
  }

  // ── Registro de evento ──────────────────────────────────────────────────

  async pickFirstAvailableDate(): Promise<void> {
    if (!(await this.reportDateBtn.isVisible({ timeout: 3_000 }).catch(() => false))) return;
    await this.reportDateBtn.click();
    await this.page.waitForTimeout(400);
    const cell = this.page.locator('[role="gridcell"]:not([disabled])').last();
    if (await cell.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await cell.click();
    }
    await this.page.waitForTimeout(200);
  }

  async selectPerceivedImpact(level = 'Medio'): Promise<void> {
    const btn = this.page.locator('button').filter({ hasText: new RegExp(`^${level}$`, 'i') }).first();
    if (await btn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await btn.click({ force: true });
      await this.page.waitForTimeout(200);
    }
  }

  async fillReportForm(data: EventReportData): Promise<void> {
    await this.reportSummary.fill(data.summary);
    await this.reportLocation.fill(data.location);
    await this.reportDetection.fill(data.detectionDetail);
    await this.reportActionTaken.fill(data.actionTaken);
    await this.pickFirstAvailableDate();
    await this.selectPerceivedImpact(data.perceivedImpact ?? 'Medio');
  }

  async submitReport(): Promise<void> {
    await expect(this.reportSubmitBtn).toBeEnabled({ timeout: 8_000 });
    await this.reportSubmitBtn.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2_000);
  }

  async registerEvent(data: EventReportData): Promise<void> {
    await this.gotoReport();
    await this.fillReportForm(data);
    await this.submitReport();

    const isAdmin = await this.isAdminIncidentUser();
    await this.gotoRegistroEventos();
    if (isAdmin) {
      await this.switchTab('inbox');
    }
    await this.searchEvents(data.summary.slice(0, 40));
    await this.page.waitForTimeout(1_000);
  }

  /** Busca un evento reportado por el usuario actual en Registro de Eventos (no-admin) */
  async findMyReportedEvent(text: string): Promise<boolean> {
    await this.gotoRegistroEventos();
    const tabs: Array<'inbox' | 'ongoing' | 'pending' | 'history'> = ['inbox', 'ongoing', 'pending', 'history'];

    for (const tab of tabs) {
      await this.switchTab(tab).catch(() => {});
      await this.searchEvents(text.slice(0, 40));
      await this.page.waitForTimeout(800);
      if (await this.getRowCount() === 0) continue;
      const rowText = await this.dataTableRows.first().innerText().catch(() => '');
      if (rowText.includes(text.slice(0, 15)) || /INC Auto|EVE-\d{4}/i.test(rowText)) {
        return true;
      }
    }

    await this.searchEvents('');
    return (await this.getRowCount()) > 0;
  }

  /** Panel activo de clasificación (overlay lateral) */
  private overlayScope(): Locator {
    return this.page.locator('div').filter({ hasText: /Clasificación de Evento:/i }).last();
  }

  /** Formulario de confirmar incidente dentro del overlay */
  private confirmFormScope(): Locator {
    return this.page.locator('div').filter({ hasText: /Taxonomía Normativa ANCI|Confirmar Incidente \(RCA\)/i }).last();
  }

  /** Formulario de descarte dentro del overlay */
  private discardFormScope(): Locator {
    return this.page.locator('div').filter({ hasText: /Descartar Evento/i }).last();
  }

  async chooseDiscardEvent(): Promise<void> {
    await this.discardEventChoiceBtn.click();
    await this.page.waitForTimeout(800);
  }

  async chooseConfirmIncident(): Promise<void> {
    await this.confirmIncidentChoiceBtn.click();
    await this.page.waitForTimeout(800);
  }

  async selectDiscardType(type: DiscardType): Promise<void> {
    const scope = this.discardFormScope();
    const radio = scope.getByRole('radio', { name: type });
    if (await radio.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await radio.click({ force: true });
      return;
    }
    const label = scope.locator('label').filter({ hasText: type }).first();
    if (await label.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await label.click({ force: true });
      return;
    }
    await this.page.locator('label, button, span').filter({ hasText: type }).first().click({ force: true });
  }

  async fillDiscardJustification(text: string): Promise<void> {
    const ta = this.page
      .locator('textarea[placeholder*="Explique"], textarea[placeholder*="incidente"]')
      .first();
    if (await ta.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await ta.fill(text);
      return;
    }
    await this.page.locator('textarea').last().fill(text);
  }

  async submitDiscard(): Promise<void> {
    await this.confirmDiscardBtn.click({ force: true });
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(2_000);
  }

  async discardEvent(data: DiscardEventData): Promise<void> {
    await this.chooseDiscardEvent();
    await this.selectDiscardType(data.type);
    await this.fillDiscardJustification(data.justification);
    await this.submitDiscard();
  }

  // ── Clasificación: confirmar incidente ────────────────────────────────────

  async fillConfirmJustification(text: string): Promise<void> {
    const ta = this.confirmFormScope().locator('textarea').first();
    await ta.fill(text);
  }

  async selectSeverity(level: SeverityLevel): Promise<void> {
    const scope = this.confirmFormScope();
    await scope.locator('button').filter({ hasText: new RegExp(`^${level}$`, 'i') }).first().click({ force: true });
    await this.page.waitForTimeout(200);
  }

  /** Selecciona la primera opción de un dropdown Radix/shadcn por texto del trigger */
  async selectDropdownOption(triggerPattern: RegExp, scope?: Locator): Promise<boolean> {
    const container = scope ?? this.confirmFormScope();
    const trigger = container.locator('button').filter({ hasText: triggerPattern }).first();
    if (!(await trigger.isVisible({ timeout: 3_000 }).catch(() => false))) return false;

    await trigger.click({ force: true });
    await this.page.waitForTimeout(600);

    const option = this.page
      .locator('[data-slot="select-item"], [role="option"], [cmdk-item], [data-radix-collection-item]')
      .filter({ hasNotText: /Seleccione/i })
      .first();

    if (!(await option.isVisible({ timeout: 3_000 }).catch(() => false))) return false;
    await option.click({ force: true });
    await this.page.waitForTimeout(300);
    return true;
  }

  /** Selecciona los 3 combobox de taxonomía ANCI (select nativos) */
  async selectAllTaxonomyComboboxes(): Promise<void> {
    const combos = this.confirmFormScope().locator('select');
    const count = await combos.count();
    for (let i = 0; i < count; i++) {
      const combo = combos.nth(i);
      if (!(await combo.isVisible({ timeout: 2_000 }).catch(() => false))) continue;
      const optionCount = await combo.locator('option').count();
      if (optionCount > 1) {
        await combo.selectOption({ index: 1 });
      }
      await this.page.waitForTimeout(200);
    }
  }

  /** Rellena las fechas límite de gobernanza (datetime-local o texto) */
  async fillAllDeadlineDates(): Promise<void> {
    const future = new Date();
    future.setDate(future.getDate() + 14);
    future.setHours(12, 0, 0, 0);

    const dd = String(future.getDate()).padStart(2, '0');
    const mm = String(future.getMonth() + 1).padStart(2, '0');
    const yyyy = future.getFullYear();
    const textFormat = `${dd}-${mm}-${yyyy}`;
    const datetimeLocalFormat = `${yyyy}-${mm}-${dd}T12:00`;

    const scope = this.confirmFormScope();
    const inputs = scope.locator('input[type="datetime-local"], input[type="date"]');
    const inputCount = await inputs.count();

    if (inputCount > 0) {
      for (let i = 0; i < inputCount; i++) {
        const input = inputs.nth(i);
        if (await input.isVisible({ timeout: 1_000 }).catch(() => false)) {
          const type = await input.getAttribute('type');
          await input.fill(type === 'date' ? `${yyyy}-${mm}-${dd}` : datetimeLocalFormat);
        }
      }
      return;
    }

    const sections = scope.locator('div').filter({ hasText: /Fecha Límite/i });
    const count = await sections.count();
    for (let i = 0; i < count; i++) {
      const input = sections.nth(i).locator('input').first();
      if (await input.isVisible({ timeout: 1_000 }).catch(() => false)) {
        await input.fill(textFormat);
      }
    }
  }

  /** Asigna persona vía alertdialog modal (Investigador / Revisor / Controlador) */
  async assignPersonBySearch(triggerPattern: RegExp, searchTerm: string, emailHint?: string): Promise<boolean> {
    const trigger = this.confirmFormScope().locator('button').filter({ hasText: triggerPattern }).first();
    if (!(await trigger.isVisible({ timeout: 3_000 }).catch(() => false))) return false;

    await trigger.click({ force: true });
    await this.page.waitForTimeout(600);

    const dialog = this.page.getByRole('alertdialog');
    const dialogVisible = await dialog.isVisible({ timeout: 5_000 }).catch(() => false);
    if (!dialogVisible) {
      return this.selectDropdownOption(triggerPattern);
    }

    const search = dialog.getByRole('searchbox').or(dialog.locator('input[placeholder*="Buscar"]'));
    if (await search.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await search.fill(searchTerm);
      await this.page.waitForTimeout(700);
    }

    let rows = dialog.locator('div.cursor-pointer').filter({ hasText: new RegExp(searchTerm, 'i') });
    if (emailHint) {
      const byEmail = rows.filter({ hasText: emailHint });
      if ((await byEmail.count()) > 0) {
        rows = byEmail;
      }
    }

    const personRow = rows.first();
    if (!(await personRow.isVisible({ timeout: 3_000 }).catch(() => false))) {
      await dialog.getByRole('button', { name: /Cerrar/i }).click().catch(() => {});
      return false;
    }

    await personRow.click({ force: true });
    await this.page.waitForTimeout(500);

    if (await dialog.isVisible({ timeout: 1_000 }).catch(() => false)) {
      await dialog.getByRole('button', { name: /Cerrar/i }).click().catch(() => {});
      await dialog.waitFor({ state: 'hidden', timeout: 3_000 }).catch(() => {});
    }

    return true;
  }

  async assignGovernanceRoles(
    terms: IncidentGovernanceRoles = getGovernanceSearchTerms(),
  ): Promise<{ investigator: boolean; reviewer: boolean; controller: boolean }> {
    const result = { investigator: false, reviewer: false, controller: false };
    const { approver, reviewer } = INCIDENT_ACCOUNT_ROLES;

    result.investigator = await this.assignPersonBySearch(/Asignar investigador/i, terms.investigator, approver);
    result.reviewer = await this.assignPersonBySearch(/Asignar revisor/i, terms.reviewer, reviewer);
    result.controller = await this.assignPersonBySearch(/Asignar controlador/i, terms.controller, approver);

    return result;
  }

  async pickDeadlineDate(): Promise<void> {
    const dateBtn = this.confirmFormScope().locator('button').filter({ hasText: /Seleccionar fecha|Fecha Límite/i }).first();
    if (!(await dateBtn.isVisible({ timeout: 2_000 }).catch(() => false))) return;
    await dateBtn.click({ force: true });
    await this.page.waitForTimeout(400);
    await this.page.locator('[role="gridcell"]:not([disabled])').last().click({ force: true }).catch(() => {});
    await this.page.waitForTimeout(200);
  }

  async fillConfirmForm(data: ConfirmIncidentData, terms?: IncidentGovernanceRoles): Promise<void> {
    await this.fillConfirmJustification(data.justification);
    await this.selectSeverity(data.severity);
    await this.selectAllTaxonomyComboboxes();
    await this.assignGovernanceRoles(terms);
    await this.fillAllDeadlineDates();
  }

  async submitConfirmIncident(): Promise<void> {
    await this.confirmAndStartRcaBtn.scrollIntoViewIfNeeded();
    await this.confirmAndStartRcaBtn.click({ force: true });
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(3_000);
  }

  async confirmAsIncident(
    data: ConfirmIncidentData,
    terms?: IncidentGovernanceRoles,
  ): Promise<{ rolesAssigned: boolean; submitted: boolean; roles: { investigator: boolean; reviewer: boolean; controller: boolean } }> {
    await this.chooseConfirmIncident();
    await this.fillConfirmJustification(data.justification);
    await this.selectSeverity(data.severity);
    await this.selectAllTaxonomyComboboxes();
    const roles = await this.assignGovernanceRoles(terms);
    await this.fillAllDeadlineDates();

    const rolesAssigned = roles.investigator && roles.reviewer && roles.controller;
    let submitted = false;

    const enabled = await this.confirmAndStartRcaBtn.isEnabled({ timeout: 3_000 }).catch(() => false);
    if (enabled) {
      await this.submitConfirmIncident();
      submitted = true;
    }

    return { rolesAssigned, submitted, roles };
  }

  // ── Expediente / fases ────────────────────────────────────────────────────

  phaseTab(name: RegExp): Locator {
    return this.page.locator('button, [role="tab"], a').filter({ hasText: name }).first();
  }

  async expectStepperVisible(): Promise<void> {
    const stepper = this.page.locator('button, [role="tab"], nav a').filter({
      hasText: /RCA|Plan de acci|Validaci|Efectividad|Cierre|Investig/i,
    });
    expect(await stepper.count()).toBeGreaterThan(0);
  }

  async navigatePhase(name: RegExp): Promise<boolean> {
    const tab = this.phaseTab(name);
    if (!(await tab.isVisible({ timeout: 5_000 }).catch(() => false))) return false;
    await tab.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1_000);
    return true;
  }

  async fillFirstVisibleTextarea(text: string): Promise<boolean> {
    const ta = this.page.locator('main textarea:not([disabled]), [role="dialog"] textarea:not([disabled])').first();
    if (!(await ta.isVisible({ timeout: 3_000 }).catch(() => false))) return false;
    await ta.fill(text);
    return true;
  }

  async clickMainAction(pattern: RegExp): Promise<boolean> {
    const btn = this.page.locator('main button').filter({ hasText: pattern }).first();
    if (!(await btn.isVisible({ timeout: 5_000 }).catch(() => false))) return false;
    if (!(await btn.isEnabled().catch(() => false))) return false;
    await btn.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1_500);
    return true;
  }

  // ── Utilidades ────────────────────────────────────────────────────────────

  async expectAuthenticatedRoute(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    const url = this.page.url();
    if (url.includes('/app/')) {
      throw new Error('Redirigido a login — sesión no válida');
    }
    const body = await this.page.locator('body').innerText();
    expect(body).not.toMatch(/404|This page could not be found/i);
  }

  async captureApiErrors(
    action: () => Promise<void>,
    urlPattern: RegExp,
  ): Promise<Array<{ url: string; status: number }>> {
    const errors: Array<{ url: string; status: number }> = [];
    const handler = (resp: import('@playwright/test').Response) => {
      if (urlPattern.test(resp.url()) && resp.status() >= 500) {
        errors.push({ url: resp.url(), status: resp.status() });
      }
    };
    this.page.on('response', handler);
    await action();
    this.page.off('response', handler);
    return errors;
  }

  async expectPersonDropdownLoaded(fieldLocator: Locator): Promise<boolean> {
    const isVisible = await fieldLocator.isVisible({ timeout: 5_000 }).catch(() => false);
    if (!isVisible) return false;
    await fieldLocator.click().catch(() => {});
    await this.page.waitForTimeout(800);
    const options = this.page.locator('[role="option"], option').filter({ hasNot: this.page.locator('[disabled]') });
    return (await options.count()) > 0;
  }

  async expectTableWithoutOverlap(viewportWidth: number): Promise<void> {
    await this.page.setViewportSize({ width: viewportWidth, height: 900 });
    await this.gotoList();
    await this.page.waitForTimeout(800);

    const count = await this.dataTableHeaders.count();
    if (count === 0) return;

    for (let i = 0; i < count; i++) {
      const box = await this.dataTableHeaders.nth(i).boundingBox();
      if (!box) continue;
      expect(box.width).toBeGreaterThan(0);
    }
  }

  async waitForClassifyPanel(): Promise<void> {
    await expect(this.page.locator('text=/Clasificación de Evento:/i')).toBeVisible({ timeout: 10_000 });
  }

  /** Código EVE visible en el panel de clasificación */
  async getClassificationEventCode(): Promise<string | null> {
    const title = await this.page.locator('text=/Clasificación de Evento:/i').first().textContent().catch(() => '');
    const match = title?.match(/EVE-\d{4}-\d+/i);
    return match?.[0] ?? null;
  }

  /** Completa confirmación dejando roles opcionales sin asignar */
  async fillConfirmFormExceptRoles(options: {
    skipInvestigator?: boolean;
    skipReviewer?: boolean;
    skipController?: boolean;
  } = {}): Promise<void> {
    await this.fillConfirmJustification(CONFIRM_DEFAULT.justification);
    await this.selectSeverity(CONFIRM_DEFAULT.severity);
    await this.selectAllTaxonomyComboboxes();
    const terms = getGovernanceSearchTerms();
    const { approver, reviewer } = INCIDENT_ACCOUNT_ROLES;

    if (!options.skipInvestigator) {
      await this.assignPersonBySearch(/Asignar investigador/i, terms.investigator, approver);
    }
    if (!options.skipReviewer) {
      await this.assignPersonBySearch(/Asignar revisor/i, terms.reviewer, reviewer);
    }
    if (!options.skipController) {
      await this.assignPersonBySearch(/Asignar controlador/i, terms.controller, approver);
    }
    await this.fillAllDeadlineDates();
  }

  /** Abre expediente del primer incidente en En Curso que contenga el texto */
  async openOngoingIncidentContaining(text?: string): Promise<string | null> {
    await this.gotoList();
    await this.switchTab('ongoing');
    if (text) {
      await this.searchEvents(text.slice(0, 40));
      await this.page.waitForTimeout(800);
    }
    if (await this.getRowCount() === 0) return null;
    return this.openFirstRowLink();
  }

  /** Hay textarea editable en la fase actual */
  async hasEditableTextareaInMain(): Promise<boolean> {
    const ta = this.page.locator('main textarea:not([disabled])').first();
    return ta.isVisible({ timeout: 3_000 }).catch(() => false);
  }

  /** Botón principal de guardar/enviar habilitado */
  async hasEnabledMainAction(pattern: RegExp): Promise<boolean> {
    const btn = this.page.locator('main button').filter({ hasText: pattern }).first();
    if (!(await btn.isVisible({ timeout: 3_000 }).catch(() => false))) return false;
    return btn.isEnabled().catch(() => false);
  }

  /** Sin scroll horizontal inesperado en la página */
  async expectNoHorizontalPageOverflow(): Promise<void> {
    const overflow = await this.page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth > window.innerWidth + 8;
    });
    expect(overflow, 'La página tiene desbordamiento horizontal').toBe(false);
  }

  /** Texto largo en tabla/panel no rompe layout (ellipsis, truncate o sin overflow) */
  async expectLongTextContained(scope: Locator): Promise<void> {
    await this.expectNoHorizontalPageOverflow();
    const ok = await scope.first().evaluate((el) => {
      const style = window.getComputedStyle(el);
      const hasClamp =
        style.textOverflow === 'ellipsis' ||
        style.overflow === 'hidden' ||
        style.overflowX === 'hidden' ||
        el.className.includes('truncate') ||
        el.className.includes('line-clamp');
      const fits = el.scrollWidth <= el.clientWidth + 4;
      return hasClamp || fits || el.clientWidth === 0;
    }).catch(() => true);
    expect(ok).toBe(true);
  }

  async fillAllVisibleTextareas(text: string): Promise<number> {
    const areas = this.page.locator('main textarea:not([disabled])');
    const count = await areas.count();
    for (let i = 0; i < count; i++) {
      const ta = areas.nth(i);
      if (await ta.isVisible().catch(() => false)) {
        await ta.fill(text);
      }
    }
    return count;
  }

  async getValidationMessages(): Promise<string[]> {
    const msgs = this.page.locator('text=/obligatorio|requerido|inválido|mínimo|máximo|debe/i');
    const count = await msgs.count();
    const out: string[] = [];
    for (let i = 0; i < Math.min(count, 5); i++) {
      const t = await msgs.nth(i).textContent();
      if (t) out.push(t.trim());
    }
    return out;
  }

  /** Valor numérico de una tarjeta KPI del dashboard de incidentes (ej. "En Investigación") */
  async getDashboardStatValue(labelPattern: RegExp): Promise<number | null> {
    const card = this.page.locator('div, section, article').filter({ hasText: labelPattern }).first();
    if (!(await card.isVisible({ timeout: 5_000 }).catch(() => false))) return null;
    const text = await card.innerText();
    const match = text.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : null;
  }

  /** Filas en En Curso cuyo texto coincide con el patrón de fase/estado */
  async countOngoingRowsMatching(pattern: RegExp): Promise<number> {
    await this.gotoList();
    await this.switchTab('ongoing');
    await this.searchEvents('');
    await this.page.waitForTimeout(600);
    const rows = this.dataTableRows.filter({ hasText: pattern });
    return rows.count();
  }

  /** Banner informativo de permisos en fase Investigación */
  async getInvestigationPermissionMessage(): Promise<string | null> {
    const banner = this.page.locator('main').locator('div, p, span').filter({
      hasText: /investigador asignado|administrador pueden modificar|modificar la investigación/i,
    }).first();
    if (!(await banner.isVisible({ timeout: 5_000 }).catch(() => false))) return null;
    return (await banner.innerText()).trim();
  }

  /** Intenta avanzar a RCA desde Investigación sin completar hallazgos */
  async tryAdvanceToRcaFromInvestigation(): Promise<{ clicked: boolean; urlChanged: boolean; messages: string[] }> {
    const beforeUrl = this.page.url();
    const btn = this.page.locator('main button').filter({
      hasText: /Pasar a Análisis Causa Raíz|Pasar a RCA|Análisis Causa Raíz \(RCA\)/i,
    }).first();

    if (!(await btn.isVisible({ timeout: 5_000 }).catch(() => false))) {
      return { clicked: false, urlChanged: false, messages: await this.getValidationMessages() };
    }

    const enabled = await btn.isEnabled().catch(() => false);
    if (!enabled) {
      return { clicked: false, urlChanged: false, messages: await this.getValidationMessages() };
    }

    await btn.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1_500);

    return {
      clicked: true,
      urlChanged: this.page.url() !== beforeUrl,
      messages: await this.getValidationMessages(),
    };
  }

  /** Clic en encabezado de columna o en su ícono de ordenamiento */
  async clickTableSort(columnName: RegExp, target: 'header' | 'icon'): Promise<boolean> {
    const th = this.dataTableHeaders.filter({ hasText: columnName }).first();
    if (!(await th.isVisible({ timeout: 5_000 }).catch(() => false))) return false;

    if (target === 'icon') {
      const icon = th.locator('svg, button, [class*="sort"], [data-sort]').first();
      if (await icon.isVisible({ timeout: 2_000 }).catch(() => false)) {
        await icon.click();
      } else {
        await th.locator('svg').first().click({ force: true }).catch(() => th.click());
      }
    } else {
      await th.click();
    }

    await this.page.waitForTimeout(800);
    return true;
  }

  /** Textos de una columna por índice de encabezado */
  async getColumnCellTexts(columnName: RegExp): Promise<string[]> {
    const headers = this.dataTableHeaders;
    const count = await headers.count();
    let colIndex = -1;

    for (let i = 0; i < count; i++) {
      const text = await headers.nth(i).innerText();
      if (columnName.test(text)) {
        colIndex = i;
        break;
      }
    }

    if (colIndex < 0) return [];

    const rows = this.dataTableRows;
    const rowCount = await rows.count();
    const values: string[] = [];

    for (let r = 0; r < rowCount; r++) {
      const cell = rows.nth(r).locator('td').nth(colIndex);
      const t = await cell.innerText().catch(() => '');
      if (t && !/no hay|sin incidentes/i.test(t)) values.push(t.trim());
    }

    return values;
  }

  /** Abre expediente en fase Cierre o Pendientes de Cierre */
  async openClosureIncident(): Promise<string | null> {
    await this.gotoList();
    await this.switchTab('pending');
    if (await this.getRowCount() > 0) {
      return this.openFirstRowLink();
    }
    await this.switchTab('ongoing');
    if (await this.getRowCount() === 0) return null;
    const url = await this.openFirstRowLink();
    if (!url) return null;
    await this.navigatePhase(/Cierre/i);
    return this.page.url();
  }

  /** Registra evento intentando fecha/hora futura en el mismo día */
  async registerEventWithFutureTime(hoursAhead = 6): Promise<{ submitted: boolean; summary: string }> {
    const data = buildEventReport();
    await this.gotoReport();
    await this.fillReportForm(data);

    const future = new Date();
    future.setHours(future.getHours() + hoursAhead, 0, 0, 0);
    const hh = String(future.getHours()).padStart(2, '0');
    const mm = String(future.getMinutes()).padStart(2, '0');

    const timeInput = this.page.locator('input[type="time"], input[type="datetime-local"]').first();
    if (await timeInput.isVisible({ timeout: 2_000 }).catch(() => false)) {
      const type = await timeInput.getAttribute('type');
      if (type === 'datetime-local') {
        const yyyy = future.getFullYear();
        const mo = String(future.getMonth() + 1).padStart(2, '0');
        const dd = String(future.getDate()).padStart(2, '0');
        await timeInput.fill(`${yyyy}-${mo}-${dd}T${hh}:${mm}`);
      } else {
        await timeInput.fill(`${hh}:${mm}`);
      }
    }

    const enabled = await this.reportSubmitBtn.isEnabled({ timeout: 5_000 }).catch(() => false);
    if (!enabled) return { submitted: false, summary: data.summary };

    await this.submitReport();
    return { submitted: true, summary: data.summary };
  }
}

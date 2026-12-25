/**
 * auth.fixture.ts — Fixture de autenticación reutilizable
 *
 * Extiende el test base de Playwright con:
 *  - Página ya autenticada (via storageState del global-setup)
 *  - Page Objects instanciados y listos para usar
 *  - Soporte multi-rol: adminPage, reviewerPage, approverPage, authorPage
 *
 * USO en tests:
 *   import { test, expect } from '../fixtures/auth.fixture';
 *   test('mi test', async ({ adminPage, dashboardPage }) => { ... });
 */
import { test as base, type Page } from '@playwright/test';
import * as fs from 'fs';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { WizardPage } from '../pages/WizardPage';
import { AssetsPage } from '../pages/AssetsPage';
import { ApprovalFlowPage } from '../pages/ApprovalFlowPage';
import { RisksPage } from '../pages/RisksPage';
import { ThreatsPage } from '../pages/ThreatsPage';
import { DocumentsPage } from '../pages/DocumentsPage';
import { KPIsPage } from '../pages/KPIsPage';
import { ContextScopePage } from '../pages/ContextScopePage';
import { OrganizationPage } from '../pages/OrganizationPage';
import { SecurityEventsPage } from '../pages/SecurityEventsPage';
import { SoaPage } from '../pages/SoaPage';
import { GovernancePage } from '../pages/GovernancePage';
import { PlanningPage } from '../pages/PlanningPage';
import { authFile } from '../helpers/authDir';
import { attachTokenCapture } from '../helpers/apiAuth';

// ── Tipos ──────────────────────────────────────────────────────────────
export type PageObjects = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  wizardPage: WizardPage;
  assetsPage: AssetsPage;
  approvalFlowPage: ApprovalFlowPage;
  risksPage: RisksPage;
  threatsPage: ThreatsPage;
  documentsPage: DocumentsPage;
  kpisPage: KPIsPage;
  contextScopePage: ContextScopePage;
  organizationPage: OrganizationPage;
  securityEventsPage: SecurityEventsPage;
  soaPage: SoaPage;
  governancePage: GovernancePage;
  planningPage: PlanningPage;
};

export type AuthFixtures = PageObjects & {
  /** Página con sesión de Admin/QA (rol por defecto) */
  adminPage: Page;
  /** Página con sesión de Revisor */
  reviewerPage: Page;
  /** Página con sesión de Aprobador */
  approverPage: Page;
  /** Página con sesión de Autor */
  authorPage: Page;
  /** Página SIN sesión — para tests de login/auth */
  unauthPage: Page;
  /** Page Object de login sobre la página sin sesión */
  guestLoginPage: LoginPage;
};

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:4173';

// ── Fixture ────────────────────────────────────────────────────────────
export const test = base.extend<AuthFixtures>({

  // Page Objects — usan la página autenticada del proyecto activo
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  dashboardPage: async ({ page }, use) => use(new DashboardPage(page)),
  wizardPage: async ({ page }, use) => use(new WizardPage(page)),
  assetsPage: async ({ page }, use) => use(new AssetsPage(page)),
  approvalFlowPage: async ({ page }, use) => use(new ApprovalFlowPage(page)),
  risksPage: async ({ page }, use) => use(new RisksPage(page)),
  threatsPage: async ({ page }, use) => use(new ThreatsPage(page)),
  documentsPage: async ({ page }, use) => use(new DocumentsPage(page)),
  kpisPage: async ({ page }, use) => use(new KPIsPage(page)),
  contextScopePage: async ({ page }, use) => use(new ContextScopePage(page)),
  organizationPage: async ({ page }, use) => use(new OrganizationPage(page)),
  securityEventsPage: async ({ page }, use) => use(new SecurityEventsPage(page)),
  soaPage: async ({ page }, use) => use(new SoaPage(page)),
  governancePage: async ({ page }, use) => use(new GovernancePage(page)),
  planningPage: async ({ page }, use) => use(new PlanningPage(page)),

  // Página sin sesión — para tests de login y flujos de autenticación
  unauthPage: async ({ browser }, use) => {
    const ctx = await browser.newContext({ baseURL: BASE_URL, storageState: undefined });
    const page = await ctx.newPage();
    await use(page);
    await ctx.close();
  },

  guestLoginPage: async ({ unauthPage }, use) => use(new LoginPage(unauthPage)),

  // Rol Admin — storageState configurado en playwright.config.ts
  adminPage: async ({ browser }, use) => {
    const ctx = await browser.newContext({
      baseURL: BASE_URL,
      storageState: authFile('admin'),
    });
    const page = await ctx.newPage();
    // Enganchar ANTES de cualquier goto() del test, para no perderse las
    // primeras peticiones autenticadas que la app dispara al cargar
    // (ver helpers/apiAuth.ts — necesario para que page.request no dé 401).
    attachTokenCapture(page);
    await use(page);
    await ctx.close();
  },

  // Rol Revisor — solo disponible si REVIEWER_* está en .env
  reviewerPage: async ({ browser }, use) => {
    const storageFile = authFile('reviewer');
    if (!fs.existsSync(storageFile)) {
      throw new Error(
        'No se encontró ' + storageFile + '. ' +
        'Agrega REVIEWER_EMAIL, REVIEWER_PASSWORD y REVIEWER_TOTP_SECRET al .env y corre el setup.'
      );
    }
    const ctx = await browser.newContext({ baseURL: BASE_URL, storageState: storageFile });
    const page = await ctx.newPage();
    attachTokenCapture(page);
    await use(page);
    await ctx.close();
  },

  // Rol Aprobador
  approverPage: async ({ browser }, use) => {
    const storageFile = authFile('approver');
    if (!fs.existsSync(storageFile)) {
      throw new Error(
        'No se encontró ' + storageFile + '. ' +
        'Agrega APPROVER_EMAIL, APPROVER_PASSWORD y APPROVER_TOTP_SECRET al .env y corre el setup.'
      );
    }
    const ctx = await browser.newContext({ baseURL: BASE_URL, storageState: storageFile });
    const page = await ctx.newPage();
    attachTokenCapture(page);
    await use(page);
    await ctx.close();
  },

  // Rol Autor — reutiliza admin.json si AUTHOR_EMAIL === USER_EMAIL
  authorPage: async ({ browser }, use) => {
    const authorFile = authFile('author');
    const adminFile = authFile('admin');
    const sameAsAdmin =
      process.env.AUTHOR_EMAIL &&
      process.env.USER_EMAIL &&
      process.env.AUTHOR_EMAIL.toLowerCase() === process.env.USER_EMAIL.toLowerCase();

    const storageFile = sameAsAdmin
      ? adminFile
      : fs.existsSync(authorFile)
        ? authorFile
        : '';

    if (!storageFile || !fs.existsSync(storageFile)) {
      throw new Error(
        'No se encontró sesión de autor. Agrega AUTHOR_* al .env o usa la misma cuenta que USER_EMAIL.'
      );
    }

    const ctx = await browser.newContext({ baseURL: BASE_URL, storageState: storageFile });
    const page = await ctx.newPage();
    attachTokenCapture(page);
    await use(page);
    await ctx.close();
  },
});

export { expect } from '@playwright/test';

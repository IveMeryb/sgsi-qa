import { type Page, type Locator, expect } from '@playwright/test';
import { generateTOTPSafe } from '../helpers/totp';
import { BasePage } from './BasePage';

/**
 * LoginPage — Flujo completo de autenticación SGSI (hasta 4 pasos):
 *   1. Credenciales  → #login-email + #login-password → "Ingresar"
 *   2. 2FA           → #login-2fa → "Validar 2FA"
 *   3. Empresa       → li.Login_customerItem__NpsIP ("MERY CORP II") (omitido si no es ambiguo)
 *   4. Aplicación    → img[alt="logoSGSI"] → entra al Wizard (omitido si no es ambiguo)
 */
export class LoginPage extends BasePage {
  // ── Paso 1: Credenciales ───────────────────────────────────────────
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly loginError: Locator;

  // ── Paso 2: 2FA ────────────────────────────────────────────────────
  readonly totpInput: Locator;
  readonly validateTotpButton: Locator;
  readonly totpError: Locator;

  // ── Paso 3: Selección de empresa ───────────────────────────────────
  readonly companyItem: (name: string) => Locator;
  readonly meryCorpII: Locator;

  // ── Paso 4: Selección de aplicación ───────────────────────────────
  readonly sgiAppImage: Locator;

  constructor(page: Page) {
    super(page);

    this.emailInput = page.locator('#login-email');
    this.passwordInput = page.locator('#login-password');
    this.loginButton = page.locator('button', { hasText: 'Ingresar' }).first();
    // Clases CSS-modules con hash de build (Message-module__<hash>__error) — usar
    // coincidencia parcial en vez del hash exacto, que cambia entre builds.
    this.loginError = page.locator('.Message_errorIcon__RU0s2, [class*="error"], [role="alert"]').first();

    this.totpInput = page.locator('#login-2fa');
    this.validateTotpButton = page.locator('button', { hasText: 'Validar 2FA' });
    this.totpError = page.locator('[class*="__error"]').first();

    // Ídem: [class*="customerItem"] en vez del hash exacto de build.
    this.companyItem = (name: string) =>
      page.locator('li[class*="customerItem" i]', { hasText: name });
    this.meryCorpII = this.companyItem('MERY CORP II');

    this.sgiAppImage = page.locator('img[alt="logoSGSI"]');
  }

  async goto(): Promise<void> {
    // La página de login vive directamente en /esgsi/
    await this.page.goto('/esgsi/');
    await this.page.waitForLoadState('networkidle');
  }

  /** Paso 1: ingresa las credenciales y envía el formulario */
  async enterCredentials(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }

  /** Paso 2: espera el formulario de 2FA, ingresa el código y lo valida */
  async enterTotp(code: string): Promise<void> {
    await expect(this.totpInput).toBeVisible({ timeout: 10_000 });
    await this.totpInput.fill(code);
    await this.validateTotpButton.click();
  }

  /** Abre el login y completa el paso 1 (queda en el formulario de 2FA si las credenciales son válidas) */
  async startLogin(email: string, password: string): Promise<void> {
    await this.goto();
    await this.enterCredentials(email, password);
  }

  /** Pasos 1 y 2 con un código TOTP generado a partir del secreto (queda en la selección de empresa) */
  async loginUntilCompanyStep(email: string, password: string, totpSecret: string): Promise<void> {
    await this.startLogin(email, password);
    await this.enterTotp(await generateTOTPSafe(totpSecret));
  }

  /** Pasos 3 y 4: elige la empresa y, si corresponde, la aplicación SGI. Algunas cuentas entran directo, sin selector */
  async selectCompany(company = 'MERY CORP II'): Promise<void> {
    const companyVisible = await this.companyItem(company).isVisible({ timeout: 8_000 }).catch(() => false);
    if (!companyVisible) return;
    await this.companyItem(company).click();
    const appVisible = await this.sgiAppImage.isVisible({ timeout: 8_000 }).catch(() => false);
    if (appVisible) {
      await this.sgiAppImage.click();
    }
  }

  /**
   * Login completo de 4 pasos: credenciales → 2FA → empresa → aplicación SGI.
   * Configurado para empresa "MERY CORP II" por defecto (entorno de pruebas).
   */
  async login(email: string, password: string, totpSecret: string, company = 'MERY CORP II'): Promise<void> {
    await this.loginUntilCompanyStep(email, password, totpSecret);
    await this.selectCompany(company);
    await this.page.waitForLoadState('networkidle');
    await this.expectLoggedIn();
  }

  /** El formulario de acceso desapareció: la persona entró a la aplicación */
  async expectLoggedIn(): Promise<void> {
    await expect(this.emailInput).toBeHidden({ timeout: 15_000 });
    await expect(this.totpInput).toBeHidden({ timeout: 5_000 });
  }

  /** Tras autenticarse, la cuenta multiempresa ve todas las empresas indicadas */
  async expectCompaniesListed(names: string[]): Promise<void> {
    for (const name of names) {
      await expect(this.companyItem(name)).toBeVisible({ timeout: 10_000 });
    }
  }

  async expectLoginError(): Promise<void> {
    await expect(this.loginError).toBeVisible({ timeout: 8_000 });
  }

  async expectTOTPError(): Promise<void> {
    await expect(this.totpError).toBeVisible({ timeout: 8_000 });
  }
}

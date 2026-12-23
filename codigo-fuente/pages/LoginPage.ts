import { type Page, type Locator, expect } from '@playwright/test';
import { generateTOTPSafe } from '../helpers/totp';

/**
 * LoginPage — Flujo completo de autenticación SGSI (hasta 4 pasos):
 *   1. Credenciales  → #login-email + #login-password → "Ingresar"
 *   2. 2FA           → #login-2fa → "Validar 2FA"
 *   3. Empresa       → li.Login_customerItem__NpsIP ("MERY CORP II") (omitido si no es ambiguo)
 *   4. Aplicación    → img[alt="logoSGSI"] → entra al Wizard (omitido si no es ambiguo)
 */
export class LoginPage {
  readonly page: Page;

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
    this.page = page;

    this.emailInput = page.locator('#login-email');
    this.passwordInput = page.locator('#login-password');
    this.loginButton = page.locator('button', { hasText: 'Ingresar' }).first();
    // Clases CSS-modules con hash de build (Message-module__<hash>__error) — usar
    // coincidencia parcial en vez del hash exacto, que cambia entre builds.
    this.loginError = page.locator('[class*="__error"]');

    this.totpInput = page.locator('#login-2fa');
    this.validateTotpButton = page.locator('button', { hasText: 'Validar 2FA' });
    this.totpError = page.locator('[class*="__error"]');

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

  /**
   * Login completo de 4 pasos: credenciales → 2FA → empresa → aplicación SGI.
   * Configurado para empresa "MERY CORP II" por defecto (entorno de pruebas).
   */
  async login(
    email: string,
    password: string,
    totpSecret: string,
    company = 'MERY CORP II'
  ): Promise<void> {
    await this.goto();

    // Paso 1: credenciales
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.loginButton.click();

    // Paso 2: 2FA
    await expect(this.totpInput).toBeVisible({ timeout: 10_000 });
    const code = await generateTOTPSafe(totpSecret);
    await this.totpInput.fill(code);
    await this.validateTotpButton.click();

    // Paso 3: selección de empresa (algunas cuentas entran directo, sin selector)
    const companyVisible = await this.companyItem(company).isVisible({ timeout: 8_000 }).catch(() => false);
    if (companyVisible) {
      await this.companyItem(company).click();

      // Paso 4: selección de aplicación SGI (solo aplica si hubo selección de empresa)
      const appVisible = await this.sgiAppImage.isVisible({ timeout: 8_000 }).catch(() => false);
      if (appVisible) {
        await this.sgiAppImage.click();
      }
    }

    // Confirmar que entró a la aplicación (Wizard o dashboard cargado)
    await this.page.waitForLoadState('networkidle');
    await expect(this.emailInput).toBeHidden({ timeout: 15_000 });
  }

  async expectLoginError(): Promise<void> {
    await expect(this.loginError).toBeVisible({ timeout: 8_000 });
  }

  async expectTOTPError(): Promise<void> {
    await expect(this.totpError).toBeVisible({ timeout: 8_000 });
  }
}

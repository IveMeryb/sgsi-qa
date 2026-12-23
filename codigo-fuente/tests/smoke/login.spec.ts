/**
 * @smoke @auth
 * Smoke tests del flujo de autenticación de 4 pasos:
 * credenciales → 2FA → empresa → aplicación SGI
 *
 * Usan `unauthPage` (sin storageState) para testear el login real.
 * Usan `adminPage` (con storageState) para verificar reutilización de sesión.
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { LoginPage } from '../../pages/LoginPage';
import { USERS } from '../../data/test-data';
import { generateTOTP, generateTOTPSafe } from '../../helpers/totp';
import { authFile } from '../../helpers/authDir';
import dotenv from 'dotenv';

dotenv.config();

test.describe('Login con 2FA @smoke @auth', () => {

  test('login completo 4 pasos: credenciales→2FA→empresa→SGI', async ({ unauthPage }) => {
    const loginPage = new LoginPage(unauthPage);
    await loginPage.login(USERS.admin.email, USERS.admin.password, USERS.admin.totpSecret);

    // La app es SPA — la URL se mantiene en /esgsi/ pero el login form debe desaparecer
    await expect(unauthPage.locator('input[name="login"]')).toBeHidden({ timeout: 15_000 });
    await expect(unauthPage.locator('input[name="twoFactorCode"]')).toBeHidden({ timeout: 5_000 });
  });

  test('storageState guardado contiene cookies/tokens de sesión', async () => {
    // Verifica que el archivo de sesión del rol admin existe y tiene datos de sesión
    const fs = await import('fs');
    const sessionFile = authFile('admin');
    expect(fs.existsSync(sessionFile)).toBe(true);

    const session = JSON.parse(fs.readFileSync(sessionFile, 'utf-8'));
    // Debe tener cookies o localStorage con token de autenticación
    const hasCookies = Array.isArray(session.cookies) && session.cookies.length > 0;
    const hasLocalStorage = Object.values(session.origins ?? {}).some(
      (o: any) => (o.localStorage ?? []).length > 0
    );
    expect(hasCookies || hasLocalStorage).toBe(true);
  });

  test('código TOTP generado debe ser un número de 6 dígitos', async () => {
    const code = generateTOTP(USERS.admin.totpSecret);
    expect(code).toMatch(/^\d{6}$/);
  });

  test('debe mostrar error con contraseña incorrecta', async ({ unauthPage }) => {
    const loginPage = new LoginPage(unauthPage);
    await loginPage.goto();

    await loginPage.emailInput.fill(USERS.admin.email);
    await loginPage.passwordInput.fill('password_incorrecta_99999');
    await loginPage.loginButton.click();

    // Debe aparecer indicador de error (icono o mensaje)
    await expect(
      unauthPage.locator('.Message_errorIcon__RU0s2, [class*="error"], [role="alert"]').first()
    ).toBeVisible({ timeout: 10_000 });

    // El formulario de credenciales debe seguir visible
    await expect(loginPage.emailInput).toBeVisible();
  });

  test('debe mostrar error con código TOTP inválido (000000)', async ({ unauthPage }) => {
    const loginPage = new LoginPage(unauthPage);
    await loginPage.goto();

    await loginPage.emailInput.fill(USERS.admin.email);
    await loginPage.passwordInput.fill(USERS.admin.password);
    await loginPage.loginButton.click();

    await expect(loginPage.totpInput).toBeVisible({ timeout: 10_000 });
    await loginPage.totpInput.fill('000000');
    await loginPage.validateTotpButton.click();

    // Mensaje de error 2FA debe aparecer (toast breve — class*="__error", ver LOGIN-003)
    await expect(
      unauthPage.locator('[class*="__error"]').first()
    ).toBeVisible({ timeout: 10_000 });

    // El input 2FA debe seguir visible
    await expect(loginPage.totpInput).toBeVisible();
  });

  test('debe mostrar las dos empresas disponibles tras autenticarse (cuenta multiempresa)', async ({ unauthPage }) => {
    test.skip(!USERS.multiCompany.email, 'Falta MULTI_COMPANY_EMAIL/PASSWORD/TOTP_SECRET en .env');
    const loginPage = new LoginPage(unauthPage);
    await loginPage.goto();

    await loginPage.emailInput.fill(USERS.multiCompany.email);
    await loginPage.passwordInput.fill(USERS.multiCompany.password);
    await loginPage.loginButton.click();

    await expect(loginPage.totpInput).toBeVisible({ timeout: 10_000 });
    const code = await generateTOTPSafe(USERS.multiCompany.totpSecret);
    await loginPage.totpInput.fill(code);
    await loginPage.validateTotpButton.click();

    // Deben aparecer ambas empresas
    await expect(unauthPage.locator('li[class*="customerItem" i]', { hasText: 'MERY CORP II' }))
      .toBeVisible({ timeout: 10_000 });
    await expect(unauthPage.locator('li[class*="customerItem" i]', { hasText: 'MERY CORP TEST' }))
      .toBeVisible();
  });

  test('tras seleccionar MERY CORP II debe mostrar la app SGI', async ({ unauthPage }) => {
    test.skip(!USERS.multiCompany.email, 'Falta MULTI_COMPANY_EMAIL/PASSWORD/TOTP_SECRET en .env');
    const loginPage = new LoginPage(unauthPage);
    await loginPage.goto();

    // Pasos 1 y 2
    await loginPage.emailInput.fill(USERS.multiCompany.email);
    await loginPage.passwordInput.fill(USERS.multiCompany.password);
    await loginPage.loginButton.click();
    await expect(loginPage.totpInput).toBeVisible({ timeout: 10_000 });
    const code = await generateTOTPSafe(USERS.multiCompany.totpSecret);
    await loginPage.totpInput.fill(code);
    await loginPage.validateTotpButton.click();

    // Paso 3: empresa
    await loginPage.meryCorpII.click();

    // Paso 4: selección de app — condicional (solo si el customer tiene 2+ apps)
    await unauthPage.waitForLoadState('networkidle').catch(() => {});
    if (await loginPage.sgiAppImage.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await loginPage.sgiAppImage.click();
    }

    // Login form debe desaparecer
    await expect(loginPage.emailInput).toBeHidden({ timeout: 15_000 });
  });
});

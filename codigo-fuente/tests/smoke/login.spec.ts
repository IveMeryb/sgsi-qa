/**
 * @smoke @auth
 * Smoke tests del flujo de autenticación de 4 pasos:
 * credenciales → 2FA → empresa → aplicación SGI
 *
 * Usan `guestLoginPage` (página sin storageState) para probar el login real.
 * La generación del código TOTP se verifica en las pruebas unitarias (tests/unit/totp.test.ts).
 */
import { test, expect } from '../../fixtures/auth.fixture';
import { USERS } from '../../data/test-data';
import { sessionHasCredentials } from '../../helpers/sessionFile';

test.describe('US-003 · Roles y control de acceso (RF-003): acceso con 2FA @smoke @auth', { tag: '@US-003' }, () => {

  test('Dado un usuario con credenciales válidas, cuando completa el acceso de 4 pasos (contraseña, segundo factor, empresa y aplicación), entonces ingresa al SGSI', async ({ guestLoginPage }) => {
    await guestLoginPage.login(USERS.admin.email, USERS.admin.password, USERS.admin.totpSecret);
    await guestLoginPage.expectLoggedIn();
  });

  test('Dado un usuario que ya ingresó, cuando se guarda su sesión, entonces la sesión conserva los datos de autenticación para reutilizarla', async () => {
    expect(sessionHasCredentials('admin')).toBe(true);
  });

  test('Dado un usuario con contraseña incorrecta, cuando intenta ingresar, entonces el sistema muestra un error y no avanza', async ({ guestLoginPage }) => {
    await guestLoginPage.startLogin(USERS.admin.email, 'password_incorrecta_99999');
    await guestLoginPage.expectLoginError();
    // El formulario de credenciales debe seguir visible
    await expect(guestLoginPage.emailInput).toBeVisible();
  });

  test('Dado un usuario con contraseña válida, cuando ingresa un código de segundo factor inválido, entonces el sistema muestra un error y no avanza', async ({ guestLoginPage }) => {
    await guestLoginPage.startLogin(USERS.admin.email, USERS.admin.password);
    await guestLoginPage.enterTotp('000000');
    await guestLoginPage.expectTOTPError();
    // El input 2FA debe seguir visible
    await expect(guestLoginPage.totpInput).toBeVisible();
  });

  test('Dado un usuario asociado a dos empresas, cuando se autentica, entonces puede elegir entre ambas', async ({ guestLoginPage }) => {
    test.skip(!USERS.multiCompany.email, 'Falta MULTI_COMPANY_EMAIL/PASSWORD/TOTP_SECRET en .env');
    await guestLoginPage.loginUntilCompanyStep(USERS.multiCompany.email, USERS.multiCompany.password, USERS.multiCompany.totpSecret);
    await guestLoginPage.expectCompaniesListed(['MERY CORP II', 'MERY CORP TEST']);
  });

  test('Dado un usuario asociado a dos empresas, cuando elige una, entonces ingresa a la aplicación de esa empresa', async ({ guestLoginPage }) => {
    test.skip(!USERS.multiCompany.email, 'Falta MULTI_COMPANY_EMAIL/PASSWORD/TOTP_SECRET en .env');
    await guestLoginPage.loginUntilCompanyStep(USERS.multiCompany.email, USERS.multiCompany.password, USERS.multiCompany.totpSecret);
    await guestLoginPage.selectCompany('MERY CORP II');
    await guestLoginPage.expectLoggedIn();
  });
});

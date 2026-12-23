/**
 * global-setup.ts — Ejecuta UNA sola vez antes de toda la suite.
 *
 * Flujo completo de autenticación SGSI (4 pasos):
 *   1. Email + Password → "Ingresar"
 *   2. Código TOTP      → "Validar 2FA"
 *   3. Empresa          → "MERY CORP II"
 *   4. Aplicación       → img[alt="logoSGSI"] (SGI)
 *
 * Guarda el storageState en auth/<rol>.json para reutilizarlo en todos los tests.
 */
import { chromium, type FullConfig, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import dotenv from 'dotenv';
import { AUTH_DIR, authFile } from './helpers/authDir';
import { generateTOTPSafe, validateTOTPSecret } from './helpers/totp';

dotenv.config();

const COMPANY = process.env.TEST_COMPANY ?? 'MERY CORP II';

interface RoleConfig {
  name: string;
  email: string;
  password: string;
  totpSecret: string;
  storageStatePath: string;
}

function buildRoles(): RoleConfig[] {
  const roles: RoleConfig[] = [];

  const adminEmail = process.env.USER_EMAIL;
  const adminPassword = process.env.USER_PASSWORD;
  const adminTotp = process.env.TOTP_SECRET;

  if (!adminEmail || !adminPassword || !adminTotp) {
    throw new Error(
      'Faltan variables de entorno: USER_EMAIL, USER_PASSWORD, TOTP_SECRET. ' +
      'Verifica el archivo .env.'
    );
  }
  roles.push({ name: 'admin', email: adminEmail, password: adminPassword, totpSecret: adminTotp, storageStatePath: authFile('admin') });

  if (process.env.REVIEWER_EMAIL && process.env.REVIEWER_PASSWORD && process.env.REVIEWER_TOTP_SECRET) {
    roles.push({ name: 'reviewer', email: process.env.REVIEWER_EMAIL, password: process.env.REVIEWER_PASSWORD, totpSecret: process.env.REVIEWER_TOTP_SECRET, storageStatePath: authFile('reviewer') });
  }
  if (process.env.APPROVER_EMAIL && process.env.APPROVER_PASSWORD && process.env.APPROVER_TOTP_SECRET) {
    roles.push({ name: 'approver', email: process.env.APPROVER_EMAIL, password: process.env.APPROVER_PASSWORD, totpSecret: process.env.APPROVER_TOTP_SECRET, storageStatePath: authFile('approver') });
  }
  if (
    process.env.AUTHOR_EMAIL &&
    process.env.AUTHOR_PASSWORD &&
    process.env.AUTHOR_TOTP_SECRET &&
    process.env.AUTHOR_EMAIL.toLowerCase() !== adminEmail.toLowerCase()
  ) {
    roles.push({
      name: 'author',
      email: process.env.AUTHOR_EMAIL,
      password: process.env.AUTHOR_PASSWORD,
      totpSecret: process.env.AUTHOR_TOTP_SECRET,
      storageStatePath: authFile('author'),
    });
  }

  return roles;
}

const SESSION_MAX_AGE_MS = 30 * 60 * 1000; // 30 minutos

function isSessionFresh(storageStatePath: string): boolean {
  if (!fs.existsSync(storageStatePath)) return false;
  const stat = fs.statSync(storageStatePath);
  return (Date.now() - stat.mtimeMs) < SESSION_MAX_AGE_MS;
}

async function loginRole(baseURL: string, role: RoleConfig): Promise<void> {
  if (isSessionFresh(role.storageStatePath)) {
    console.log(`  [setup] Sesion de "${role.name}" reutilizada (< 30 min) → ${role.storageStatePath}`);
    return;
  }

  const browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();

  try {
    validateTOTPSecret(role.totpSecret);
    console.log(`  [setup] Autenticando "${role.name}" (${role.email})...`);

    // ── Paso 1: Credenciales ──────────────────────────────────────────
    // El login vive directamente en /esgsi/ independientemente del baseURL configurado
    const loginURL = baseURL.replace(/\/$/, '') + '/esgsi/';
    await page.goto(loginURL);
    await page.waitForLoadState('networkidle');
    await page.locator('#login-email').fill(role.email);
    await page.locator('#login-password').fill(role.password);
    await page.locator('button', { hasText: 'Ingresar' }).first().click();

    // ── Paso 2: 2FA ───────────────────────────────────────────────────
    await expect(page.locator('#login-2fa')).toBeVisible({ timeout: 10_000 });
    const code = await generateTOTPSafe(role.totpSecret);
    await page.locator('#login-2fa').fill(code);
    await page.locator('button', { hasText: 'Validar 2FA' }).click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2_000);

    // ── Pasos 3–4: empresa + app (la URL ya incluye /esgsi/ desde el login,
    //    por lo que la detección se hace por visibilidad de los selectores,
    //    no por URL) ────────────────────────────────────────────────────
    // [class*="customerItem"] en vez del hash exacto de build (cambia entre builds).
    const companyItem = page.locator('li[class*="customerItem" i]').filter({ hasText: COMPANY });
    const companyVisible = await companyItem.isVisible({ timeout: 8_000 }).catch(() => false);

    if (companyVisible) {
      await companyItem.click();
    } else {
      const anyCompany = page.locator('li[class*="customerItem" i]').first();
      if (await anyCompany.isVisible({ timeout: 5_000 }).catch(() => false)) {
        console.log(`  [setup] "${COMPANY}" no visible — usando primera empresa disponible`);
        await anyCompany.click();
      } else {
        console.log(`  [setup] Sesión "${role.name}" entró directo a SGSI (sin selector de empresa)`);
      }
    }

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1_000);

    const sgsiLogo = page.locator('img[alt="logoSGSI"]');
    if (await sgsiLogo.isVisible({ timeout: 8_000 }).catch(() => false)) {
      await sgsiLogo.click();
    }

    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(2_000);
    expect(page.url()).toContain('/esgsi/');

    // ── Guardar sesión ────────────────────────────────────────────────
    const dir = path.dirname(role.storageStatePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    await context.storageState({ path: role.storageStatePath });
    console.log(`  [setup] Sesion guardada → ${role.storageStatePath}`);

  } catch (err) {
    const screenshotPath = `${AUTH_DIR}/${role.name}-login-error.png`;
    await page.screenshot({ path: screenshotPath, fullPage: true });
    console.error(`  [setup] FALLO login para "${role.name}". Screenshot: ${screenshotPath}`);
    throw err;
  } finally {
    await browser.close();
  }
}

async function globalSetup(config: FullConfig): Promise<void> {
  console.log('\n[global-setup] Iniciando autenticacion (flujo 4 pasos)...');
  const baseURL = config.projects[0]?.use?.baseURL ?? process.env.BASE_URL ?? 'http://localhost:4173';
  const roles = buildRoles();
  for (const role of roles) {
    await loginRole(baseURL, role);
  }
  console.log(`[global-setup] ${roles.length} rol(es) autenticado(s). Suite lista.\n`);
}

export default globalSetup;

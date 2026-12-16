import type { Page, APIResponse } from '@playwright/test';

/**
 * apiAuth.ts — Workaround para llamadas autenticadas a /apiesgsi/ vía page.request.
 *
 * Diagnóstico (2026-08-03): el access token real de la app dura solo ~120s y se
 * adjunta a cada petición mediante un interceptor de Axios que vive DENTRO de la
 * página (React). page.request es un cliente HTTP aparte de Playwright que no
 * ejecuta el JS de la página, así que nunca ve ese header Authorization y toda
 * llamada a /apiesgsi/ vía page.request.get(...) devuelve 401 ("Ruta protegida,
 * debe proporcionar un token de acceso") — incluso para módulos que funcionan
 * perfecto en la UI real (se confirmó con FODA, KPI, etc.).
 *
 * Esta capa "espía" pasivamente el header Authorization real que la propia app
 * adjunta en sus peticiones normales (disparadas por page.goto / navegación) y
 * lo reutiliza para las llamadas de diagnóstico de la suite (getProcesses,
 * getProcessSteps, reassignStep). No inventa ni fuerza tokens — solo reaprovecha
 * uno legítimo ya emitido por el propio front-end en la sesión actual.
 */

type CapturedToken = { token: string; capturedAt: number };

const tokenByPage = new WeakMap<Page, CapturedToken>();
const listenerAttached = new WeakSet<Page>();

/** Vigencia conservadora del access token real (~120s) antes de considerarlo vencido. */
const TOKEN_TTL_MS = 100_000;

/**
 * Engancha un listener pasivo de requests en la página para capturar el header
 * Authorization real que la app adjunta en sus propias llamadas a /apiesgsi/.
 * Debe llamarse UNA vez por página, idealmente apenas se crea (antes de navegar),
 * para no perderse las primeras peticiones. Es seguro llamarla varias veces.
 */
export function attachTokenCapture(page: Page): void {
  if (listenerAttached.has(page)) return;
  listenerAttached.add(page);

  page.on('request', (req) => {
    if (!/\/apiesgsi\//i.test(req.url())) return;
    const auth = req.headers()['authorization'];
    if (auth && auth.toLowerCase().startsWith('bearer ')) {
      tokenByPage.set(page, { token: auth, capturedAt: Date.now() });
    }
  });
}

/**
 * Espera hasta tener un token capturado "fresco". Si la página acaba de navegar
 * (page.goto), la propia app dispara peticiones autenticadas en los primeros
 * segundos, así que normalmente no hace falta forzar nada — solo dar tiempo.
 */
async function ensureFreshToken(page: Page, timeoutMs = 8_000): Promise<string | null> {
  attachTokenCapture(page); // no-op si ya estaba enganchado

  const existing = tokenByPage.get(page);
  if (existing && Date.now() - existing.capturedAt < TOKEN_TTL_MS) {
    return existing.token;
  }

  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const t = tokenByPage.get(page);
    if (t && Date.now() - t.capturedAt < TOKEN_TTL_MS) return t.token;
    await new Promise((r) => setTimeout(r, 200));
  }

  // Último recurso: forzar tráfico autenticado. Si la página nunca navegó
  // (about:blank — típico cuando un test llama a un helper de diagnóstico
  // ANTES de cualquier page.goto), reload() no sirve de nada porque no hay
  // nada que recargar. En ese caso navegamos al home de la app; si ya había
  // contenido cargado, un reload basta para reprovocar las llamadas del
  // interceptor de Axios.
  const waiter = page.waitForRequest((r) => /\/apiesgsi\//i.test(r.url()), { timeout: 8_000 }).catch(() => null);
  const isBlank = page.url() === 'about:blank';
  if (isBlank) {
    await page.goto('/', { waitUntil: 'domcontentloaded' }).catch(() => {});
  } else {
    await page.reload().catch(() => {});
  }
  await waiter;

  return tokenByPage.get(page)?.token ?? null;
}

/** GET autenticado a /apiesgsi/ reutilizando el token real capturado de la app. */
export async function authedGet(page: Page, url: string): Promise<APIResponse> {
  const token = await ensureFreshToken(page);
  return page.request.get(url, token ? { headers: { Authorization: token } } : undefined);
}

/** POST autenticado a /apiesgsi/ reutilizando el token real capturado de la app. */
export async function authedPost(
  page: Page,
  url: string,
  data?: Record<string, unknown>,
): Promise<APIResponse> {
  const token = await ensureFreshToken(page);
  return page.request.post(url, {
    data,
    headers: token ? { Authorization: token } : undefined,
  });
}

/**
 * Ejecuta las pruebas de humo (@smoke) contra la MAQUETA local del SGSI.
 *   node mock-sgsi/run-mock-smoke.js [argumentos extra de playwright]
 * - Guarda las sesiones del prototipo en auth-mock/ (nunca toca auth/, donde están las sesiones reales).
 * - Levanta el servidor, corre Playwright con playwright.mock.config.ts y lo apaga.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

const root = process.cwd();
const PORT = process.env.MOCK_PORT || '4173';
const env = {
  ...process.env,
  MOCK_PORT: PORT,
  BASE_URL: `http://localhost:${PORT}`,
  TEST_COMPANY: 'MERY CORP II',
  // Credenciales FICTICIAS, solo válidas para la maqueta
  USER_EMAIL: 'qa.admin@mock.local',
  USER_PASSWORD: 'Mock-Pass-123!',
  TOTP_SECRET: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
  MULTI_COMPANY_EMAIL: 'qa.multi@mock.local',
  MULTI_COMPANY_PASSWORD: 'Mock-Pass-123!',
  MULTI_COMPANY_TOTP_SECRET: 'KRSXG5CTMVRXEZLUKRSXG5CTMVRXEZLU',
};
// Las variables REVIEWER_/APPROVER_/AUTHOR_ del .env real no se usan con la maqueta
// Vacías (no borradas): dotenv no sobrescribe variables ya definidas, así el .env real no se cuela
for (const r of ['REVIEWER', 'APPROVER', 'AUTHOR']) for (const f of ['EMAIL', 'PASSWORD', 'TOTP_SECRET']) env[`${r}_${f}`] = '';

// Las sesiones del prototipo se guardan en su propia carpeta (auth-mock/): no se tocan las sesiones reales de auth/
env.AUTH_DIR = 'auth-mock';
fs.rmSync(path.join(root, env.AUTH_DIR), { recursive: true, force: true });

// Si el puerto ya está ocupado (por ejemplo, la demo 'npm run mock:demo' sigue abierta), se aborta con un mensaje claro:
// de lo contrario las pruebas correrían contra otro servidor y fallarían por motivos ajenos a la suite.
function portBusy() {
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${PORT}/esgsi/`, (r) => { r.resume(); resolve(true); });
    req.on('error', () => resolve(false));
  });
}
let server = null;
const stop = () => { try { server && server.kill(); } catch {} };
process.on('exit', stop);

function waitUp(n = 40) {
  return new Promise((resolve, reject) => {
    const tick = (left) => {
      http.get(`http://localhost:${PORT}/esgsi/`, (r) => { r.resume(); resolve(); })
        .on('error', () => (left <= 0 ? reject(new Error('La maqueta no inició')) : setTimeout(() => tick(left - 1), 250)));
    };
    tick(n);
  });
}

portBusy().then((busy) => {
  if (busy) {
    console.error(`\nEl puerto ${PORT} ya está en uso: hay otra instancia de la maqueta abierta (por ejemplo 'npm run mock:demo').`);
    console.error('Ciérrala con Ctrl+C y vuelve a ejecutar el comando.\n');
    process.exit(1);
  }
  server = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env, stdio: 'inherit' });
  return waitUp();
}).then(() => {
  // Capa a ejecutar: --tag=smoke | regression | e2e | all (por defecto smoke), o una historia de usuario: --tag=US-001
  const TAGS = { smoke: '@smoke', regression: '@regression', e2e: '@e2e', all: '@smoke|@regression|@e2e' };
  const tagArg = (process.argv.find((a) => a.startsWith('--tag=')) || '--tag=smoke').split('=')[1];
  const tag = TAGS[tagArg] || (/^US-\d{3}$/i.test(tagArg) ? '@' + tagArg.toUpperCase() : null) || process.env.MOCK_TAG || '@smoke';
  const extra = process.argv.slice(2).filter((a) => !a.startsWith('--tag='));
  const isWin = process.platform === 'win32';
  // En Windows el comando pasa por cmd.exe, donde el carácter | actúa como pipe: se entrecomilla el patrón
  const grep = isWin ? `"${tag}"` : tag;
  const args = ['playwright', 'test', '--config=playwright.mock.config.ts', '--grep', grep, ...extra];
  const pw = spawn(isWin ? 'npx.cmd' : 'npx', args, { env, stdio: 'inherit', shell: isWin });
  pw.on('exit', (code) => { stop(); process.exit(code ?? 1); });
}).catch((e) => { console.error(e.message); stop(); process.exit(1); });

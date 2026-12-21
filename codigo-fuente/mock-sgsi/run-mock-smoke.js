/**
 * Ejecuta las pruebas de humo (@smoke) contra la MAQUETA local del SGSI.
 *   node mock-sgsi/run-mock-smoke.js [argumentos extra de playwright]
 * - Respalda y limpia auth/*.json (las sesiones del ambiente real no sirven con la maqueta).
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

// Respaldar sesiones reales
const authDir = path.join(root, 'auth');
if (fs.existsSync(authDir)) {
  const bak = path.join(authDir, '_real_backup');
  fs.mkdirSync(bak, { recursive: true });
  for (const f of fs.readdirSync(authDir)) {
    if (f.endsWith('.json')) fs.renameSync(path.join(authDir, f), path.join(bak, f));
  }
}

const server = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env, stdio: 'inherit' });
const stop = () => { try { server.kill(); } catch {} };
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

waitUp().then(() => {
  // Capa a ejecutar: --tag=smoke | regression | e2e | all (por defecto smoke)
  const TAGS = { smoke: '@smoke', regression: '@regression', e2e: '@e2e', all: '@smoke|@regression|@e2e' };
  const tagArg = (process.argv.find((a) => a.startsWith('--tag=')) || '--tag=smoke').split('=')[1];
  const tag = TAGS[tagArg] || process.env.MOCK_TAG || '@smoke';
  const extra = process.argv.slice(2).filter((a) => !a.startsWith('--tag='));
  const isWin = process.platform === 'win32';
  // En Windows el comando pasa por cmd.exe, donde el carácter | actúa como pipe: se entrecomilla el patrón
  const grep = isWin ? `"${tag}"` : tag;
  const args = ['playwright', 'test', '--config=playwright.mock.config.ts', '--grep', grep, ...extra];
  const pw = spawn(isWin ? 'npx.cmd' : 'npx', args, { env, stdio: 'inherit', shell: isWin });
  pw.on('exit', (code) => { stop(); process.exit(code ?? 1); });
}).catch((e) => { console.error(e.message); stop(); process.exit(1); });

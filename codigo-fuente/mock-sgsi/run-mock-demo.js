/**
 * Levanta el prototipo para usarlo a mano (demostración o sesión con usuario) y muestra en
 * la terminal el código TOTP vigente para el segundo factor. Todo es ficticio.
 *   npm run mock:demo
 */
const { spawn } = require('child_process');
const crypto = require('crypto');
const path = require('path');

const PORT = process.env.MOCK_PORT || '4173';
const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
const env = {
  ...process.env, MOCK_PORT: PORT, TEST_COMPANY: 'MERY CORP II',
  USER_EMAIL: 'qa.admin@mock.local', USER_PASSWORD: 'Mock-Pass-123!', TOTP_SECRET: SECRET,
};

function b32(s) {
  const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = '';
  for (const c of s) bits += a.indexOf(c).toString(2).padStart(5, '0');
  const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}
function totp(now = Date.now()) {
  const ctr = Buffer.alloc(8); ctr.writeBigUInt64BE(BigInt(Math.floor(now / 30000)));
  const h = crypto.createHmac('sha1', b32(SECRET)).update(ctr).digest();
  const o = h[19] & 15;
  return String(((h.readUInt32BE(o) & 0x7fffffff) % 1000000)).padStart(6, '0');
}

const srv = spawn(process.execPath, [path.join(__dirname, 'server.js')], { env, stdio: 'inherit' });
console.log('\n=== PROTOTIPO PARA USO MANUAL (datos y credenciales ficticios) ===');
console.log(`URL:        http://localhost:${PORT}/esgsi/`);
console.log('Correo:     qa.admin@mock.local');
console.log('Contraseña: Mock-Pass-123!');
console.log('Empresa:    MERY CORP II');
console.log('Ctrl+C para detener.\n');
let last = '';
setInterval(() => {
  const c = totp(); const left = 30 - (Math.floor(Date.now() / 1000) % 30);
  const line = `Código 2FA vigente: ${c}  (cambia en ${String(left).padStart(2)} s)`;
  if (c !== last) { console.log(line); last = c; }
}, 1000);
process.on('SIGINT', () => { srv.kill(); process.exit(0); });

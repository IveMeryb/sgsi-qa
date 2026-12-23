// Levanta la maqueta, calcula el código TOTP y ejecuta la colección Postman con Newman.
// Uso (desde la raíz del proyecto):  npm run mock:api  (puerto: variable MOCK_PORT, por defecto 4173)
const { spawn } = require('child_process');
const crypto = require('crypto');
const http = require('http');
const path = require('path');
const fs = require('fs');

const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
function b32(s){const a='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let b='';for(const c of s)b+=a.indexOf(c).toString(2).padStart(5,'0');const o=[];for(let i=0;i+8<=b.length;i+=8)o.push(parseInt(b.slice(i,i+8),2));return Buffer.from(o);}
function totp(){const c=Buffer.alloc(8);c.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const h=crypto.createHmac('sha1',b32(SECRET)).update(c).digest();const o=h[h.length-1]&15;return String(((h[o]&127)<<24|h[o+1]<<16|h[o+2]<<8|h[o+3])%1e6).padStart(6,'0');}

const dir = __dirname;
const PORT = process.env.MOCK_PORT || '4173';
const env = { ...process.env, MOCK_PORT: PORT, TEST_COMPANY: 'MERY CORP II', USER_EMAIL: 'qa.admin@mock.local', USER_PASSWORD: 'Mock-Pass-123!', TOTP_SECRET: SECRET };
for (const r of ['REVIEWER','APPROVER','AUTHOR','MULTI_COMPANY']) for (const f of ['EMAIL','PASSWORD','TOTP_SECRET']) env[`${r}_${f}`] = '';
const server = spawn(process.execPath, [path.join(dir, 'mock-sgsi', 'server.js')], { env, stdio: 'ignore' });

function waitPort(n){return new Promise((ok,ko)=>{const t=()=>http.get(`http://localhost:${PORT}/`,()=>ok()).on('error',()=>n--?setTimeout(t,300):ko(new Error('La maqueta no inició')));t();});}
(async () => {
  try {
    await waitPort(30);
    const out = path.join(process.cwd(), 'newman-report-mock'); fs.mkdirSync(out, { recursive: true });
    const args = ['newman','run',path.join(dir,'postman','SGSI_API_maqueta.postman_collection.json'),
      '--env-var',`otp=${totp()}`,'--env-var',`baseUrl=http://localhost:${PORT}`,'--reporters','cli,junit,json','--reporter-junit-export',path.join(out,'newman-junit.xml'),'--reporter-json-export',path.join(out,'newman-resultado.json')];
    const newmanBin = require.resolve('newman/bin/newman.js', { paths: [process.cwd(), dir] });
    const cp = spawn(process.execPath, [newmanBin, ...args.slice(1)], { stdio: 'inherit' });
    cp.on('exit', (code) => { server.kill(); process.exit(code); });
  } catch (e) { console.error(e.message); server.kill(); process.exit(1); }
})();

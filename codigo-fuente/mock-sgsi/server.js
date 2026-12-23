/**
 * MAQUETA del SGSI (mock) — SOLO para ejecutar la suite QA localmente.
 *
 * NO es el SGSI real ni contiene su lógica: reproduce únicamente lo que
 * necesitan las pruebas de humo (login de 4 pasos con TOTP, panel, gobierno,
 * wizard y contexto/alcance), con los mismos selectores que usan los Page Objects.
 * Los resultados obtenidos contra esta maqueta NO son evidencia del SGSI real.
 *
 * Sin dependencias: solo módulos nativos de Node (>= 18).
 */
const http = require('http');
const crypto = require('crypto');

const DEFECT = process.env.MOCK_DEFECT || ''; // inyección de defectos, ver modules.js
const PORT = Number(process.env.MOCK_PORT || 4173);
const SECRET = 'mock-sgsi-secret-no-es-real';
const COMPANY_MAIN = 'MERY CORP II';
const COMPANY_SECOND = 'MERY CORP TEST';

// ── Usuarios ficticios (se pasan por variables de entorno desde run-mock-smoke.js) ──
const USERS = [];
function addUser(prefix, companies) {
  const email = process.env[prefix + '_EMAIL'];
  if (!email) return;
  USERS.push({
    email: email.toLowerCase(),
    password: process.env[prefix + '_PASSWORD'],
    totp: process.env[prefix + '_TOTP_SECRET'] || (prefix === 'USER' ? process.env.TOTP_SECRET : undefined),
    companies,
  });
}
addUser('USER', [COMPANY_MAIN]);
addUser('REVIEWER', [COMPANY_MAIN]);
addUser('APPROVER', [COMPANY_MAIN]);
addUser('AUTHOR', [COMPANY_MAIN]);
addUser('MULTI_COMPANY', [COMPANY_MAIN, COMPANY_SECOND]);

// ── TOTP RFC 6238 (SHA-1, 6 dígitos, 30 s) ──
function base32Decode(s) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of s.replace(/=+$/, '').replace(/\s+/g, '').toUpperCase()) {
    const v = alphabet.indexOf(c);
    if (v < 0) return null;
    bits += v.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}
function hotp(key, counter) {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', key).update(buf).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}
function verifyTotp(secret, code) {
  const key = base32Decode(secret || '');
  if (!key || !/^\d{6}$/.test(code || '')) return false;
  const step = Math.floor(Date.now() / 30000);
  return [-1, 0, 1].some((d) => hotp(key, step + d) === code);
}

// ── Tokens firmados sin estado (sobreviven a reinicios del servidor) ──
function sign(payload, ttlMs) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + ttlMs })).toString('base64url');
  const mac = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return body + '.' + mac;
}
function verify(token) {
  if (!token || !token.includes('.')) return null;
  const [body, mac] = token.split('.');
  const good = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (mac !== good) return null;
  try {
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}
function cookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((c) => {
    const i = c.indexOf('=');
    if (i > 0) out[c.slice(0, i).trim()] = decodeURIComponent(c.slice(i + 1).trim());
  });
  return out;
}

// ── HTML ──
const css = `
*{box-sizing:border-box}body{margin:0;font-family:Inter,Arial,sans-serif;color:#1f2937;background:#f5f7fa}
.banner{background:#7c2d12;color:#fff;font-size:12px;padding:4px 12px;text-align:center}
.layout{display:flex;min-height:calc(100vh - 26px)}
aside{width:240px;background:#102b42;color:#fff;padding:12px;font-size:14px}
aside a,aside button{display:block;width:100%;text-align:left;color:#dbe7f3;background:none;border:0;padding:8px 10px;border-radius:6px;text-decoration:none;font-size:14px;cursor:pointer}
aside a:hover,aside button:hover{background:#1c4466}
aside .sub{margin-left:14px}aside .sub[hidden]{display:none}
main{flex:1;padding:24px}h1{margin-top:0;color:#102b42}h2,h3{color:#102b42}
.card{background:#fff;border:1px solid #d9e1ea;border-radius:10px;padding:16px;margin-bottom:16px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
table{border-collapse:collapse;width:100%;background:#fff}th,td{border:1px solid #d9e1ea;padding:8px;text-align:left;font-size:14px}th{background:#eaf0f7}
.btn{background:#1f6fb2;color:#fff;border:0;border-radius:6px;padding:8px 14px;cursor:pointer;font-size:14px}
input,textarea{padding:8px;border:1px solid #b8c2cc;border-radius:6px;font-size:14px;width:100%;margin:4px 0 10px}
.kpi{background:#eaf0f7;border:1px solid #c9d6e4;border-radius:8px;padding:12px;text-align:left;cursor:pointer;font-size:15px}
.mx{display:grid;grid-template-columns:repeat(5,1fr);gap:3px;max-width:320px}.mx div{height:34px;border-radius:4px}
.login{max-width:380px;margin:60px auto}.cust{list-style:none;padding:0}
.cust li{background:#fff;border:1px solid #d9e1ea;border-radius:8px;padding:12px;margin:8px 0;cursor:pointer}
.msg{padding:8px 10px;border-radius:6px;background:#fee2e2;color:#7f1d1d;margin:8px 0;font-size:14px}
`;
const BANNER = '<div class="banner">MAQUETA DE PRUEBAS — no es el SGSI real. Los resultados contra esta maqueta no son evidencia del sistema real.</div>';

const NAV = [
  ['/esgsi/dashboard/', 'Dashboard'],
  ['/esgsi/asset-inventory/', 'Activos'],
  ['/esgsi/governance/company/', 'Organización'],
  ['/esgsi/governance/area/', 'Áreas'],
  ['/esgsi/governance/roles-responsibilities/', 'Roles y responsabilidades'],
  ['/esgsi/governance/persons/', 'Personas'],
  ['/esgsi/governance/positions/', 'Cargos'],
  ['/esgsi/governance/chart/', 'Organigrama'],
  ['/esgsi/governance/sgsi-communications-log/', 'Matriz de Comunicaciones'],
  ['/esgsi/stake-holder/', 'Partes interesadas'],
  ['/esgsi/context-scope/organizational-context/', 'Contexto organizacional'],
  ['/esgsi/context-scope/foda/', 'Análisis FODA'],
  ['/esgsi/context-scope/pestel/', 'PESTEL'],
  ['/esgsi/context-scope/executive-summary/', 'Resumen ejecutivo'],
  ['/esgsi/context-scope/scope/', 'Alcance'],
  ['/esgsi/context-scope/strategic-objective/', 'Objetivos estratégicos'],
  ['/esgsi/context-scope/kpi/', 'KPIs'],
  ['/esgsi/context-scope/monitoring-results/', 'Seguimiento y resultados'],
];
const WIZ = [
  ['/esgsi/wizard/welcome/', 'Bienvenido'],
  ['/esgsi/wizard/context/', 'Contexto'],
  ['/esgsi/wizard/management/', 'Activos y Riesgos'],
  ['/esgsi/wizard/formalization/', 'Formalización'],
];

function shell(title, inner) {
  const links = NAV.map(([h, t]) => `<a href="${h}">${t}</a>`).join('');
  const wiz = WIZ.map(([h, t]) => `<a class="sub" href="${h}">${t}</a>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${title} · SGSI (maqueta)</title><style>${css}</style></head><body>${BANNER}
<div class="layout"><aside><button type="button" id="wiz-toggle" aria-expanded="false">Wizard</button><div id="wiz-sub" hidden>${wiz}</div>${links}</aside>
<main>${inner}</main></div>
<script>
const t=document.getElementById('wiz-toggle'),s=document.getElementById('wiz-sub');
t.addEventListener('click',()=>{s.hidden=!s.hidden;t.setAttribute('aria-expanded',String(!s.hidden));});
// El front real adjunta el token Bearer en las llamadas a /apiesgsi/ (interceptor Axios); la maqueta lo imita.
fetch('/apiesgsi/ping',{headers:{Authorization:'Bearer '+(localStorage.getItem('sgsi_token')||'')}}).then(r=>r.text()).catch(()=>{});
</script></body></html>`;
}

function page(title, inner) { return shell(title, `<h1>${title}</h1>${inner}`); }

const loginHtml = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Ingreso · SGSI (maqueta)</title><style>${css}</style></head><body>${BANNER}
<div class="login card">
<h2>Corvus ESGSI (maqueta)</h2>
<div id="msgs"></div>
<form id="step1"><label>Correo</label><input id="login-email" type="text" autocomplete="off">
<label>Contraseña</label><input id="login-password" type="password" autocomplete="off">
<button class="btn" type="submit">Ingresar</button></form>
<form id="step2" hidden><label>Código de verificación (2FA)</label><input id="login-2fa" type="text" inputmode="numeric" autocomplete="off">
<button class="btn" type="submit">Validar 2FA</button></form>
<div id="step3" hidden><h3>Seleccione la empresa</h3><ul class="cust" id="companies"></ul></div>
<div id="step4" hidden><h3>Seleccione la aplicación</h3><div id="apps"></div></div>
</div>
<script>
const $=id=>document.getElementById(id);let pre=null,chosen=null;
function err(m){const d=document.createElement('div');d.setAttribute('role','alert');d.className='msg Message-module__mock__error';d.textContent=m;$('msgs').replaceChildren(d);}
async function post(u,b){const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});return {ok:r.ok,data:await r.json().catch(()=>({}))};}
$('step1').addEventListener('submit',async e=>{e.preventDefault();
  const r=await post('/apiesgsi/auth/login',{email:$('login-email').value,password:$('login-password').value});
  if(!r.ok){err('Credenciales inválidas');return;}
  pre=r.data.pre;$('msgs').replaceChildren();$('step1').hidden=true;$('step2').hidden=false;});
$('step2').addEventListener('submit',async e=>{e.preventDefault();
  const r=await post('/apiesgsi/auth/2fa',{pre,code:$('login-2fa').value});
  if(!r.ok){err('Código 2FA inválido');return;}
  pre=r.data.pre;$('msgs').replaceChildren();$('step2').hidden=true;$('step3').hidden=false;
  const ul=$('companies');r.data.companies.forEach(c=>{const li=document.createElement('li');li.className='Login_customerItem__mock';li.textContent=c;
    li.addEventListener('click',()=>{chosen=c;$('step3').hidden=true;$('step4').hidden=false;
      const a=document.createElement('img');a.alt='logoSGSI';a.width=96;a.style.cursor='pointer';
      a.src='data:image/svg+xml;utf8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" rx="14" fill="#1f6fb2"/><text x="48" y="58" font-size="26" fill="#fff" text-anchor="middle" font-family="Arial">SGSI</text></svg>');
      a.addEventListener('click',async()=>{const s=await post('/apiesgsi/auth/session',{pre,company:chosen});
        if(s.ok){localStorage.setItem('sgsi_token',s.data.token);location.href='/esgsi/wizard/welcome/';}});
      $('apps').replaceChildren(a);});
    ul.appendChild(li);});});
</script></body></html>`;

// ── Contenido de páginas ──
const personsRows = [
  ['11.111.111-1', 'Persona Ficticia Uno', 'uno@mock.local'],
  ['22.222.222-2', 'Persona Ficticia Dos', 'dos@mock.local'],
];
const modules = require('./modules');
function routeHtml(path) {
  const extra = modules(path, { page });
  if (extra) return extra;
  switch (path) {
    case '/esgsi/dashboard/': {
      const mx = ['#bbf7d0', '#fde68a', '#fecaca'];
      const cells = Array.from({ length: 25 }, (_, i) => `<div style="background:${mx[Math.min(2, Math.floor((i % 5 + Math.floor(i / 5)) / 3.4))]}"></div>`).join('');
      return shell('Dashboard', `<h1>Dashboard</h1>
<div class="card"><h2>KPIs Configurados</h2><div class="grid">
<button class="kpi group/btn" type="button">Disponibilidad de sistemas 99%</button>
<button class="kpi group/btn" type="button">Cumplimiento SoA 62%</button>
<button class="kpi group/btn" type="button">Capacitación completada 80%</button></div></div>
<div class="card"><h3>MAPA DE RELACIONES</h3><p>Activos → Amenazas → Riesgos → Controles (datos ficticios)</p></div>
<div class="card"><h2>Matriz de Riesgo</h2><div class="mx">${cells}</div></div>
<div class="card"><h2>Documentos</h2>
<h3>Política de Seguridad de la Información</h3><p>Estado: Publicado</p>
<h3>Manual del SGSI</h3><p>Estado: En revisión</p>
<h3>Procedimiento de Respaldo</h3><p>Estado: Borrador</p></div>
<div class="card"><h2>Accesos rápidos</h2>
<a href="/esgsi/wizard/welcome/">Wizard</a> · <a href="/esgsi/asset-inventory/">Inventario activos</a> · <a href="/esgsi/governance/persons/">Personas</a></div>`);
    }
    case '/esgsi/wizard/welcome/':
      return shell('Wizard', `<h1>Tu camino al SGSI certificado</h1>
<div class="grid">
<div class="card"><h3>Nivel 1: Diagnóstico y Alcance</h3><p>Contexto organizacional y alcance.</p><button class="btn" type="button">Continuar Nivel</button></div>
<div class="card"><h3>Nivel 2: Activos y Riesgos</h3><p>Inventario y evaluación.</p><button class="btn" type="button">Revisar Detalles</button></div>
<div class="card"><h3>Nivel 3: Puesta en marcha</h3><p>Formalización del SGSI.</p><button class="btn" type="button">Revisar Detalles</button></div></div>`);
    case '/esgsi/wizard/context/':
      return shell('Contexto', `<h1>Contexto del SGSI</h1>
<div class="card"><h2>Información y Alcance</h2><button class="btn" type="button">Revisar Sección</button></div>
<div class="card"><h2>Gobierno</h2><button class="btn" type="button">Revisar Sección</button></div>`);
    case '/esgsi/wizard/management/':
      return shell('Activos y Riesgos', `<h1>Activos y Riesgos</h1>
<div class="card"><h2>Nivel 2</h2><p>Secciones completadas: 2 de 5 · En progreso</p>
<div style="background:#e5e7eb;border-radius:6px;height:10px;width:260px"><div style="background:#1f6fb2;height:10px;width:40%;border-radius:6px"></div></div>
<p><button class="btn" type="button">Revisar</button></p></div>`);
    case '/esgsi/wizard/formalization/':
      return page('Formalización', '<div class="card"><p>Nivel 3 — pantalla de formalización (maqueta).</p></div>');
    case '/esgsi/governance/company/':
      return page('Organización', `<div class="card"><label>Razón social</label><input value="MERY CORP II (ficticia)" disabled><label>RUT</label><input value="76.000.001-1" disabled><p><button class="btn" type="button">Editar</button></p></div>`);
    case '/esgsi/governance/persons/':
      return page('Personas', `<div class="card"><input type="search" placeholder="Buscar por nombre, RUT o correo"><p><button class="btn" type="button">Agregar persona</button></p>
<table><thead><tr><th>RUT</th><th>Nombre</th><th>Correo</th></tr></thead><tbody>${(DEFECT === 'D12' ? [] : personsRows).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
    case '/esgsi/context-scope/scope/':
      return page('Alcance del SGSI', `<div class="card"><p><button class="btn" type="button">Nueva Versión</button></p>
<table><thead><tr><th>Versión</th><th>Estado</th><th>Fecha</th></tr></thead><tbody><tr><td>1.0</td><td>Publicado</td><td>2026-05-01</td></tr></tbody></table></div>`);
    case '/esgsi/context-scope/kpi/':
      return page('KPIs del SGSI', `<div class="card"><p><button class="btn" type="button">Nueva versión</button></p>
<table><thead><tr><th>Versión</th><th>Estado</th></tr></thead><tbody><tr><td>1.0</td><td>Borrador</td></tr></tbody></table></div>`);
    default: {
      const all = NAV.concat(WIZ).find(([h]) => h === path);
      const name = all ? all[1] : null;
      if (!name && !/^\/esgsi\/(governance|context-scope|stake-holder|asset-inventory|wizard)\//.test(path)) return null;
      return page(name || 'Módulo', '<div class="card"><p>Pantalla simplificada de la maqueta: este módulo carga, pero no tiene la funcionalidad del SGSI real.</p></div>');
    }
  }
}

// ── Servidor ──
function send(res, code, body, type = 'text/html; charset=utf-8', extra = {}) {
  res.writeHead(code, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store', ...extra });
  res.end(body);
}
function readJson(req) {
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => (d += c));
    req.on('end', () => { try { resolve(JSON.parse(d || '{}')); } catch { resolve({}); } });
  });
}
const json = (res, code, obj, extra) => send(res, code, JSON.stringify(obj), 'application/json', extra);

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  let path = url.pathname;

  // API
  if (path.startsWith('/apiesgsi/')) {
    if (req.method === 'POST' && path === '/apiesgsi/auth/login') {
      const b = await readJson(req);
      const u = USERS.find((x) => x.email === String(b.email || '').toLowerCase() && (DEFECT === 'D01' || x.password === b.password));
      return u ? json(res, 200, { pre: sign({ step: 1, email: u.email }, 5 * 60_000) }) : json(res, 401, { message: 'Credenciales inválidas' });
    }
    if (req.method === 'POST' && path === '/apiesgsi/auth/2fa') {
      const b = await readJson(req);
      const p = verify(b.pre);
      const u = p && USERS.find((x) => x.email === p.email);
      if (!u || p.step !== 1 || !(DEFECT === 'D02' ? /^\d{6}$/.test(b.code || '') : verifyTotp(u.totp, b.code))) return json(res, 401, { message: 'Código 2FA inválido' });
      return json(res, 200, { pre: sign({ step: 2, email: u.email }, 5 * 60_000), companies: u.companies });
    }
    if (req.method === 'POST' && path === '/apiesgsi/auth/session') {
      const b = await readJson(req);
      const p = verify(b.pre);
      const u = p && p.step === 2 && USERS.find((x) => x.email === p.email);
      if (!u || !u.companies.includes(b.company)) return json(res, 401, { message: 'Sesión inválida' });
      const token = sign({ email: u.email, company: b.company }, 8 * 3600_000);
      return json(res, 200, { token }, { 'Set-Cookie': `sgsi_session=${encodeURIComponent(token)}; Path=/; SameSite=Lax; Max-Age=28800` });
    }
    const auth = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!verify(auth)) return json(res, 401, { message: 'Ruta protegida, debe proporcionar un token de acceso' });
    // Recursos de ejemplo (nombres de ruta tomados del front real; datos y formato FICTICIOS de la maqueta)
    if (req.method === 'GET' && path === '/apiesgsi/person/getListByCustomerId') {
      return json(res, 200, [
        { id: 1, rut: '11.111.111-1', nombre: 'Persona Ficticia Uno', correo: 'uno@mock.local' },
        { id: 2, rut: '22.222.222-2', nombre: 'Persona Ficticia Dos', correo: 'dos@mock.local' },
      ]);
    }
    if (req.method === 'GET' && path === '/apiesgsi/document-flow/process') {
      return json(res, 200, [
        { id: 101, entity: 'EXECUTIVE_SUMMARY', estado: 'EN_REVISION' },
        { id: 102, entity: 'INITIATIVE', estado: 'BORRADOR' },
      ]);
    }
    if (req.method === 'GET' && (path === '/apiesgsi/executive-summary' || path === '/apiesgsi/executive-summary/')) {
      return json(res, 200, { id: 1, version: 1, estado: 'BORRADOR', titulo: 'Resumen ejecutivo (maqueta)' });
    }
    return json(res, 200, { ok: true });
  }

  if (path === '/' ) { res.writeHead(302, { Location: '/esgsi/' }); return res.end(); }
  if (!path.startsWith('/esgsi')) return send(res, 404, 'No encontrado', 'text/plain');
  if (!path.endsWith('/')) { res.writeHead(302, { Location: path + '/' + url.search }); return res.end(); }

  const session = verify(cookies(req).sgsi_session);
  if (path === '/esgsi/') {
    if (session) { res.writeHead(302, { Location: '/esgsi/dashboard/' }); return res.end(); }
    return send(res, 200, loginHtml);
  }
  if (!session) { res.writeHead(302, { Location: '/esgsi/' }); return res.end(); }
  const html = routeHtml(path);
  return html ? send(res, 200, html) : send(res, 404, page('No encontrado', '<p>Ruta inexistente en la maqueta.</p>'));
}).listen(PORT, () => console.log(`[mock-sgsi] escuchando en http://localhost:${PORT}/esgsi/  (MAQUETA — no es el SGSI real)`));

/**
 * Prueba de efectividad de la suite: introduce defectos conocidos en la MAQUETA, uno por vez,
 * ejecuta la suite completa y registra si alguna prueba falla (defecto detectado).
 *   npm run mock:defects                 -> los 12 defectos
 *   npm run mock:defects -- D03 D08      -> solo los indicados
 * Los defectos se activan con la variable MOCK_DEFECT (ver server.js y modules.js);
 * sin ella la maqueta funciona con normalidad. Es una medición sobre la maqueta, no sobre el SGSI real.
 */
const { spawnSync } = require('child_process');
const path = require('path');

const DEFECTS = {
  D01: 'El login acepta cualquier contraseña',
  D02: 'El 2FA acepta cualquier código de 6 dígitos',
  D03: 'El buscador de activos no filtra',
  D04: '"Agregar activo" no abre el formulario',
  D05: 'Guardar un activo no lo agrega a la tabla',
  D06: 'Ordenar por Código no ordena',
  D07: 'La pestaña "No Vigentes" no cambia la lista',
  D08: 'Un documento vigente aparece como "Borrador"',
  D09: 'La matriz de riesgos muestra una pantalla de error (500)',
  D10: 'La bandeja de entrada muestra una pantalla de error (500)',
  D11: 'La Declaración de Aplicabilidad no muestra ningún control',
  D12: 'El listado de Personas aparece vacío',
};
const wanted = process.argv.slice(2).filter((a) => /^D\d\d$/.test(a));
const ids = wanted.length ? wanted : ['BASE', ...Object.keys(DEFECTS)];
const runner = path.join(__dirname, 'run-mock-smoke.js');
const rows = [];

for (const id of ids) {
  const label = id === 'BASE' ? 'Sin defecto (referencia)' : DEFECTS[id];
  process.stdout.write(`${id}  ${label} ... `);
  const env = { ...process.env, MOCK_DEFECT: id === 'BASE' ? '' : id };
  const r = spawnSync(process.execPath, [runner, '--tag=all', '--reporter=dot'], { env, encoding: 'utf8', cwd: process.cwd() });
  const out = (r.stdout || '') + (r.stderr || '');
  const num = (re) => Number((out.match(re) || [0, 0])[1]);
  const failed = num(/(\d+) failed/), passed = num(/(\d+) passed/);
  const detected = id === 'BASE' ? failed === 0 : failed > 0;
  rows.push({ id, label, passed, failed, detected });
  console.log(id === 'BASE' ? `${passed} passed, ${failed} failed` : `${detected ? 'DETECTADO' : 'NO detectado'} (${passed} passed, ${failed} failed)`);
}
const seeded = rows.filter((x) => x.id !== 'BASE');
const hits = seeded.filter((x) => x.detected).length;
console.log(`\nDefectos detectados: ${hits} de ${seeded.length}`);
const base = rows.find((x) => x.id === 'BASE');
if (base && base.failed > 0) { console.log('La referencia sin defectos no quedó en verde: el resultado no es válido.'); process.exit(2); }
process.exit(0);

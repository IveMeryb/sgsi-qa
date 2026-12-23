/**
 * Módulos adicionales de la MAQUETA (no es el SGSI real): activos, KPIs, riesgos,
 * planificación, SoA y flujo documental. Datos y textos FICTICIOS.
 * Estas pantallas existen para que las pruebas de regresión y E2E publicadas
 * en este repositorio puedan ejecutarse sin acceso al sistema de la empresa.
 */
// Inyección de defectos para evaluar la efectividad de las pruebas (npm run mock:defects).
// Sin la variable MOCK_DEFECT la maqueta se comporta con normalidad.
const D = process.env.MOCK_DEFECT || '';
const ASSETS = [
  ['AC-001', 'Servidor de archivos (ficticio)', 'Hardware', 'Área TI', 'Infraestructura', 3, 3, 2, 'Alta'],
  ['AC-002', 'Base de datos de clientes (ficticia)', 'Datos', 'Área Comercial', 'Información', 3, 3, 3, 'Alta'],
  ['AC-003', 'Política de Seguridad de la Información', 'Documento', 'Oficial de Seguridad', 'Documentación', 2, 3, 2, 'Media'],
  ['AC-004', 'Aplicación de gestión interna (ficticia)', 'Software', 'Área TI', 'Aplicaciones', 2, 2, 2, 'Media'],
  ['AC-005', 'Notebook corporativo (ficticio)', 'Hardware', 'Área Administración', 'Equipos', 1, 2, 1, 'Baja'],
  ['AC-006', 'Política de Respaldo', 'Documento', 'Área TI', 'Documentación', 2, 3, 2, 'Media'],
];
const DELETED = [['AC-900', 'Servidor antiguo (ficticio)', 'Hardware', 'Área TI', 'Infraestructura', 1, 1, 1, 'Baja']];

const KPIS = ['Incidentes reportados (KPI)', 'Activos críticos con vulnerabilidades', 'Cumplimiento de respaldos', 'Capacitaciones completadas'];

const GENERIC = {
  '/esgsi/risk-management/risk-matrix/': ['Matriz de riesgos', 'Matriz de riesgos del SGSI (datos ficticios).', [['Riesgo', 'Probabilidad', 'Impacto', 'Nivel'], ['Pérdida de disponibilidad del servidor', 'Media', 'Alto', 'Alto'], ['Acceso no autorizado a información', 'Baja', 'Alto', 'Medio']]],
  '/esgsi/risk-management/organizational-risks/': ['Riesgos organizacionales', 'Riesgos de nivel organizacional (datos ficticios).', [['Riesgo', 'Responsable', 'Estado'], ['Dependencia de proveedor único', 'Área TI', 'Abierto']]],
  '/esgsi/risk-management/accepted-risks/': ['Riesgos aceptados', 'Riesgos aceptados por la dirección (datos ficticios).', [['Riesgo', 'Aprobado por', 'Fecha'], ['Obsolescencia de equipo no crítico', 'Dirección', '2026-05-10']]],
  '/esgsi/risk-management/identifying-threats-vulnerabilities/': ['Amenazas y vulnerabilidades', 'Identificación de amenazas y vulnerabilidades por activo (datos ficticios).', [['Activo', 'Amenaza', 'Vulnerabilidad'], ['Servidor de archivos (ficticio)', 'Falla de hardware', 'Sin redundancia']]],
  '/esgsi/risk-treatment/': ['Plan de tratamiento de riesgos', 'Acciones de tratamiento (datos ficticios).', [['Riesgo', 'Tratamiento', 'Estado'], ['Pérdida de disponibilidad del servidor', 'Mitigar', 'En curso']]],
  '/esgsi/planning-resources/initiative/': ['Iniciativas del SGSI', 'Iniciativas de mejora del SGSI (datos ficticios).', [['Iniciativa', 'Responsable', 'Estado'], ['Programa de respaldos', 'Área TI', 'En curso']]],
  '/esgsi/planning-resources/training/': ['Capacitaciones', 'Plan de capacitaciones (datos ficticios).', [['Capacitación', 'Fecha', 'Estado'], ['Concientización en seguridad', '2026-06-15', 'Planificada']]],
  '/esgsi/planning-resources/resource-review/': ['Revisión de recursos', 'Revisión de recursos del SGSI (datos ficticios).', [['Recurso', 'Revisión', 'Estado'], ['Presupuesto anual', '2026-03-01', 'Aprobado']]],
  '/esgsi/soa-controls/applicability-statement/': ['Declaración de Aplicabilidad (SoA)', 'Controles del Anexo A y su aplicabilidad (datos ficticios).', [['Control', 'Aplica', 'Estado'], ['A.5.1 Políticas de seguridad', 'Sí', 'Implementado'], ['A.8.13 Respaldo de la información', 'Sí', 'Parcial']]],
  '/esgsi/soa-controls/risk-control-linkage/': ['Vínculo de controles', 'Vínculo entre riesgos y controles (datos ficticios).', [['Riesgo', 'Control', 'Estado'], ['Pérdida de disponibilidad del servidor', 'A.8.13 Respaldo de la información', 'Parcial']]],
  '/esgsi/doc-flow/inbox/': ['Bandeja de entrada', 'Documentos pendientes de revisión o aprobación (datos ficticios).', [['Documento', 'Versión', 'Estado', 'Acción'], ['Manual del SGSI', '2.0', 'En revisión', 'Ver']]],
  '/esgsi/doc-flow/my-documents/': ['Mis documentos', 'Documentos creados por la persona usuaria (datos ficticios).', [['Documento', 'Versión', 'Estado'], ['Procedimiento de Respaldo', '1.0', 'Borrador']]],
  '/esgsi/doc-flow/current-documents/': ['Documentos vigentes', 'Documentos publicados (datos ficticios).', [['Documento', 'Versión', 'Estado'], ['Política de Seguridad de la Información', '1.0', 'Publicado']]],
  '/esgsi/doc-flow/create/': ['Crear documentos', 'Creación de documentos del SGSI (maqueta).', null],
  '/esgsi/doc-flow/configuration/': ['Configuración del flujo', 'Configuración de roles del flujo de aprobación (maqueta).', null],
  '/esgsi/doc-flow/edition/': ['Edición de documentos', 'Edición de documentos en borrador (maqueta).', null],
  '/esgsi/doc-flow/groups/': ['Grupos de documentos', 'Grupos de documentos del SGSI (maqueta).', null],
};

const tbl = (rows) => `<table><thead><tr>${rows[0].map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${c === 'Publicado' ? '<button type="button" class="btn">Publicado</button>' : c === 'Ver' ? '<button type="button" class="btn">Ver</button>' : c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

function assetsHtml(page) {
  return page('Inventario de Activos', `<div class="card">
<p><button class="btn" type="button" id="add">Agregar activo</button> <button class="btn" type="button">Importar Excel</button> <button class="btn" type="button">Exportar Excel</button> <button class="btn" type="button">Configurar flujo</button> <button class="btn" type="button">Cambiar vista agrupada</button></p>
<div role="tablist"><button role="tab" id="tab-active" aria-selected="true" class="btn">Vigentes (${ASSETS.length})</button> <button role="tab" id="tab-deleted" aria-selected="false" class="btn">No Vigentes (${DELETED.length})</button></div>
<input type="text" placeholder="Buscar por nombre" id="q">
<table><thead><tr><th><button type="button" id="sort">Código</button></th><th>Nombre</th><th>Tipo</th><th>Propietario</th><th>Grupo</th><th>C</th><th>I</th><th>A</th><th>Criticidad</th><th>Acciones</th></tr></thead><tbody id="rows"></tbody></table>
</div>
<div id="dlg" role="dialog" aria-label="Agregar activo" hidden style="position:fixed;top:20%;left:35%;background:#fff;border:1px solid #b8c2cc;border-radius:10px;padding:18px;width:360px;box-shadow:0 8px 30px #0003">
<h3>Agregar activo</h3><label>Nombre</label><input id="f-name"><label>Tipo</label><input id="f-type"><label>Propietario</label><input id="f-owner">
<p><button class="btn" type="button" id="save">Guardar</button> <button class="btn" type="button" id="cancel">Cancelar</button></p></div>
<script>
let active=${JSON.stringify(ASSETS)};const deleted=${JSON.stringify(DELETED)};let list=active,asc=true;
const rows=document.getElementById('rows'),q=document.getElementById('q');
function draw(){const t=q.value.toLowerCase();rows.replaceChildren();
 list.filter(r=>${D==='D03'?'true':'r[1].toLowerCase().includes(t)'}).forEach(r=>{const tr=document.createElement('tr');
  tr.innerHTML=r.map(c=>'<td>'+c+'</td>').join('')+'<td><button type="button">Abrir menú</button></td>';rows.appendChild(tr);});}
q.addEventListener('input',draw);
document.getElementById('sort').addEventListener('click',()=>{${D==='D06'?'':"list=[...list].sort((a,b)=>asc?a[0].localeCompare(b[0]):b[0].localeCompare(a[0]));"}asc=!asc;draw();});
function tab(which){${D==='D07'?'':"list=which==='a'?active:deleted;"}
 document.getElementById('tab-active').setAttribute('aria-selected',String(which==='a'));
 document.getElementById('tab-deleted').setAttribute('aria-selected',String(which!=='a'));draw();}
document.getElementById('tab-active').addEventListener('click',()=>tab('a'));
document.getElementById('tab-deleted').addEventListener('click',()=>tab('d'));
const dlg=document.getElementById('dlg');
document.getElementById('add').addEventListener('click',()=>{${D==='D04'?'':'dlg.hidden=false;'}});
document.getElementById('cancel').addEventListener('click',()=>{dlg.hidden=true;});
document.getElementById('save').addEventListener('click',()=>{const n=document.getElementById('f-name').value.trim();if(!n)return;
 active=[...active,['AC-'+String(active.length+100),n,document.getElementById('f-type').value||'-',document.getElementById('f-owner').value||'-','-',1,1,1,'Baja']];
 ${D==='D05'?'active.pop();':''}list=active;dlg.hidden=true;draw();});
draw();
</script>`);
}

function kpiHtml(page) {
  return page('KPIs del SGSI', `<div class="card"><p><button class="btn" type="button">Nueva versión</button> <button class="btn" type="button">Seleccionar del Catálogo</button> <button class="btn" type="button">Crear Personalizado</button></p>
<table><thead><tr><th>Versión</th><th>Fecha</th><th>Responsable</th><th>Items</th><th>Estado</th><th>Acción</th></tr></thead>
<tbody><tr><td>1.0</td><td>2026-05-01</td><td>Persona Ficticia Uno</td><td>${KPIS.length}</td><td><button type="button" class="btn">Publicado</button></td><td><button type="button" class="btn">Ver</button></td></tr></tbody></table></div>
<div class="card">${KPIS.map((k) => `<h3>${k}</h3>`).join('')}</div>`);
}

const errorPage = (page) => page('Error', '<div class="card"><p>Error 500: Error del servidor. Intente nuevamente más tarde.</p></div>');
module.exports = function modules(path, { page }) {
  if (D === 'D09' && path === '/esgsi/risk-management/risk-matrix/') return errorPage(page);
  if (D === 'D10' && path === '/esgsi/doc-flow/inbox/') return errorPage(page);
  if (path === '/esgsi/asset-inventory/') return assetsHtml(page);
  if (path === '/esgsi/context-scope/kpi/') return kpiHtml(page);
  let g = GENERIC[path];
  if (g && D === 'D08' && path === '/esgsi/doc-flow/current-documents/') g = [g[0], g[1], [g[2][0], ['Política de Seguridad de la Información', '1.0', 'Borrador']]];
  if (g && D === 'D11' && path === '/esgsi/soa-controls/applicability-statement/') g = [g[0], g[1], [g[2][0]]];
  if (g) return page(g[0], `<div class="card"><p>${g[1]}</p>${g[2] ? tbl(g[2]) : ''}</div>`);
  return null;
};

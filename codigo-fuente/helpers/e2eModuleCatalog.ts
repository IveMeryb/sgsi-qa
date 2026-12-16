/**
 * Catálogo E2E — todos los módulos SGSI (lista acordada con QA, sin wizard).
 * Fuente de rutas: sgsi-qa-clean/support/rutas.ts
 */
import type { DocFlowModuleConfig } from './docFlowModuleHelpers';
import {
  FODA_MODULE,
  PESTEL_MODULE,
  KPI_MODULE,
  EXEC_MODULE,
  OBJ_MODULE,
  STK_MODULE,
  COM_MODULE,
  SCOPE_MODULE,
  ALCANCE_CONTEXTO_MODULE,
  SOA_MODULE,
  SOA_DECLARATION_MODULE,
  MONITORING_MODULE,
  RISK_MATRIX_MODULE,
  ASSET_INVENTORY_MODULE,
  RESOURCE_REVIEW_MODULE,
  TRAINING_MODULE,
  COM_LOG_MODULE,
} from './docFlowModuleHelpers';

export type E2eStrategy = 'doc_flow_full' | 'doc_flow_custom' | 'module_journey' | 'multi_role';

export type ModuleJourneyHints = {
  heading?: RegExp;
  actionButton?: RegExp;
  tableHint?: RegExp;
  verifySidebar?: boolean;
};

export type E2eModuleEntry = {
  id: string;
  name: string;
  url: string;
  slug: string;
  group: string;
  strategy: E2eStrategy;
  tags: string[];
  specFile?: string;
  config?: DocFlowModuleConfig;
  journey?: ModuleJourneyHints;
};

/** Módulos con spec dedicado en tests/e2e/modules/*-aprobacion-e2e.spec.ts */
const DOC_FLOW_WITH_DEDICATED_SPEC = new Set([
  'foda',
  'pestel',
  'kpi',
  'resumen-ejecutivo',
  'objetivos',
  'partes-interesadas',
  'matriz-comunicaciones',
  'alcance',
  'soa',
  'iniciativas',
  'capacitacion',
  'revision-recursos',
  'seguimiento',
  'matriz-comunicaciones-gobierno',
  'soa-declaracion',
  'inventario-activos',
  'matriz-riesgos',
]);

export const E2E_MODULE_CATALOG: E2eModuleEntry[] = [
  // ── Planificación ──
  {
    id: 'iniciativas',
    name: 'Iniciativas',
    url: '/esgsi/planning-resources/initiative/',
    slug: 'iniciativas',
    group: 'Planificación',
    strategy: 'doc_flow_custom',
    tags: ['@iniciativas'],
    specFile: 'iniciativas-aprobacion-e2e.spec.ts',
  },
  {
    id: 'capacitacion',
    name: 'Capacitación',
    url: TRAINING_MODULE.url,
    slug: 'capacitacion',
    group: 'Planificación',
    strategy: 'doc_flow_full',
    tags: ['@capacitacion'],
    config: TRAINING_MODULE,
  },
  {
    id: 'revision-recursos',
    name: 'Revisión de recursos',
    url: RESOURCE_REVIEW_MODULE.url,
    slug: 'revision-recursos',
    group: 'Planificación',
    strategy: 'doc_flow_full',
    tags: ['@revision-recursos'],
    config: RESOURCE_REVIEW_MODULE,
  },

  // ── Contexto y alcance ──
  {
    id: 'alcance',
    name: 'Alcance SGSI',
    url: ALCANCE_CONTEXTO_MODULE.url,
    slug: 'alcance',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@alcance'],
    specFile: 'alcance-aprobacion-e2e.spec.ts',
    config: SCOPE_MODULE,
  },
  {
    id: 'alcance-contexto',
    name: 'Alcance del SGSI',
    url: ALCANCE_CONTEXTO_MODULE.url,
    slug: 'alcance-contexto',
    group: 'Contexto',
    strategy: 'module_journey',
    tags: ['@alcance'],
    journey: {
      heading: /alcance/i,
      actionButton: /Nueva versi|Enviar a Revisi/i,
    },
  },
  {
    id: 'foda',
    name: 'FODA',
    url: FODA_MODULE.url,
    slug: 'foda',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@foda'],
    specFile: 'foda-aprobacion-e2e.spec.ts',
    config: FODA_MODULE,
  },
  {
    id: 'kpi',
    name: 'KPI',
    url: KPI_MODULE.url,
    slug: 'kpi',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@kpi'],
    specFile: 'kpi-aprobacion-e2e.spec.ts',
    config: KPI_MODULE,
  },
  {
    id: 'objetivos',
    name: 'Objetivos estratégicos',
    url: OBJ_MODULE.url,
    slug: 'objetivos',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@objetivos'],
    specFile: 'objetivos-aprobacion-e2e.spec.ts',
    config: OBJ_MODULE,
  },
  {
    id: 'pestel',
    name: 'PESTEL',
    url: PESTEL_MODULE.url,
    slug: 'pestel',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@pestel'],
    specFile: 'pestel-aprobacion-e2e.spec.ts',
    config: PESTEL_MODULE,
  },
  {
    id: 'resumen-ejecutivo',
    name: 'Resumen ejecutivo',
    url: EXEC_MODULE.url,
    slug: 'resumen-ejecutivo',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@resumen-ejecutivo'],
    specFile: 'resumen-ejecutivo-aprobacion-e2e.spec.ts',
    config: EXEC_MODULE,
  },
  {
    id: 'seguimiento',
    name: 'Seguimiento y resultados',
    url: MONITORING_MODULE.url,
    slug: 'seguimiento',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@seguimiento'],
    config: MONITORING_MODULE,
  },
  {
    id: 'partes-interesadas',
    name: 'Partes interesadas',
    url: STK_MODULE.url,
    slug: 'partes-interesadas',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@partes-interesadas'],
    specFile: 'partes-interesadas-aprobacion-e2e.spec.ts',
    config: STK_MODULE,
  },
  {
    id: 'matriz-comunicaciones',
    name: 'Matriz / Registro de Comunicaciones (contexto)',
    url: COM_MODULE.url,
    slug: 'matriz-comunicaciones',
    group: 'Contexto',
    strategy: 'doc_flow_full',
    tags: ['@matriz-comunicaciones'],
    specFile: 'matriz-comunicaciones-aprobacion-e2e.spec.ts',
    config: COM_MODULE,
  },
  {
    id: 'matriz-comunicaciones-gobierno',
    name: 'Matriz / Registro de Comunicaciones (gobierno)',
    url: COM_LOG_MODULE.url,
    slug: 'matriz-comunicaciones-gobierno',
    group: 'Gobierno',
    strategy: 'doc_flow_full',
    tags: ['@matriz-comunicaciones'],
    config: COM_LOG_MODULE,
  },

  // ── SOA ──
  {
    id: 'soa',
    name: 'Controles y SOA',
    url: SOA_MODULE.url,
    slug: 'soa',
    group: 'SOA',
    strategy: 'doc_flow_full',
    tags: ['@soa'],
    specFile: 'soa-aprobacion-e2e.spec.ts',
    config: SOA_MODULE,
  },
  {
    id: 'soa-declaracion',
    name: 'Declaración de aplicabilidad (SOA)',
    url: SOA_DECLARATION_MODULE.url,
    slug: 'soa-declaracion',
    group: 'SOA',
    strategy: 'doc_flow_full',
    tags: ['@soa'],
    config: SOA_DECLARATION_MODULE,
  },
  {
    id: 'vinculo-riesgos-controles',
    name: 'Vínculo de Riesgos y Controles',
    url: '/esgsi/soa-controls/risk-control-linkage/',
    slug: 'vinculo-riesgos-controles',
    group: 'SOA',
    strategy: 'module_journey',
    tags: ['@soa', '@riesgos'],
    journey: {
      heading: /v[ií]nculo|riesgo.*control|linkage/i,
      actionButton: /Vincular|Asociar|Guardar|Editar/i,
      verifySidebar: true,
    },
  },

  // ── Plataforma / documental ──
  {
    id: 'dashboard',
    name: 'Dashboard',
    url: '/esgsi/dashboard/',
    slug: 'dashboard',
    group: 'Plataforma',
    strategy: 'module_journey',
    tags: ['@dashboard'],
    journey: {
      heading: /dashboard|panel|inicio/i,
      verifySidebar: true,
    },
  },
  {
    id: 'bandeja',
    name: 'Bandeja de entrada',
    url: '/esgsi/doc-flow/inbox/',
    slug: 'bandeja',
    group: 'Documental',
    strategy: 'module_journey',
    tags: ['@bandeja', '@doc-flow'],
    journey: {
      heading: /bandeja|inbox|pendiente/i,
      tableHint: /t[ií]tulo|documento|estado/i,
    },
  },
  {
    id: 'configuraciones',
    name: 'Configuraciones',
    url: '/esgsi/doc-flow/configuration/',
    slug: 'configuraciones',
    group: 'Documental',
    strategy: 'module_journey',
    tags: ['@doc-flow'],
    journey: {
      heading: /configuraci|flujo|aprobaci/i,
    },
  },
  {
    id: 'crear-documento',
    name: 'Crear documento',
    url: '/esgsi/doc-flow/create/',
    slug: 'crear-documento',
    group: 'Documental',
    strategy: 'module_journey',
    tags: ['@doc-flow'],
    journey: {
      heading: /crear|nuevo documento/i,
      actionButton: /Crear|Nuevo|Guardar/i,
    },
  },
  {
    id: 'edicion-documento',
    name: 'Edición de documento',
    url: '/esgsi/doc-flow/edition/',
    slug: 'edicion-documento',
    group: 'Documental',
    strategy: 'module_journey',
    tags: ['@doc-flow'],
    journey: {
      tableHint: /versi[oó]n|documento|estado/i,
    },
  },
  {
    id: 'grupos',
    name: 'Grupos',
    url: '/esgsi/doc-flow/groups/',
    slug: 'grupos',
    group: 'Documental',
    strategy: 'module_journey',
    tags: ['@doc-flow'],
    journey: {
      heading: /grupo/i,
      actionButton: /Crear|Nuevo|Agregar/i,
    },
  },
  {
    id: 'documentos-vigentes',
    name: 'Documentos vigentes',
    url: '/esgsi/doc-flow/current-documents/',
    slug: 'documentos-vigentes',
    group: 'Documental',
    strategy: 'module_journey',
    tags: ['@doc-flow'],
    journey: {
      tableHint: /vigente|publicado|documento/i,
    },
  },
  {
    id: 'mis-documentos',
    name: 'Mis documentos',
    url: '/esgsi/doc-flow/my-documents/',
    slug: 'mis-documentos',
    group: 'Documental',
    strategy: 'module_journey',
    tags: ['@doc-flow'],
    journey: {
      tableHint: /documento|versi[oó]n|estado/i,
    },
  },

  // ── Gobierno ──
  {
    id: 'gobierno-roles',
    name: 'Gobierno y Roles',
    url: '/esgsi/wizard/context/government/',
    slug: 'gobierno-roles',
    group: 'Gobierno',
    strategy: 'module_journey',
    tags: ['@gobierno'],
    journey: {
      heading: /gobierno|roles|organizaci/i,
      verifySidebar: true,
    },
  },
  {
    id: 'areas',
    name: 'Áreas',
    url: '/esgsi/governance/area/',
    slug: 'areas',
    group: 'Gobierno',
    strategy: 'module_journey',
    tags: ['@gobierno'],
    journey: {
      heading: /[áa]rea/i,
      actionButton: /Agregar|Crear|Nueva/i,
      tableHint: /nombre|[áa]rea/i,
    },
  },
  {
    id: 'cargos',
    name: 'Cargos',
    url: '/esgsi/governance/positions/',
    slug: 'cargos',
    group: 'Gobierno',
    strategy: 'module_journey',
    tags: ['@gobierno'],
    journey: {
      heading: /cargo/i,
      actionButton: /Agregar|Crear|Nuevo/i,
    },
  },
  {
    id: 'organigrama',
    name: 'Organigrama',
    url: '/esgsi/governance/chart/',
    slug: 'organigrama',
    group: 'Gobierno',
    strategy: 'module_journey',
    tags: ['@gobierno'],
    journey: {
      heading: /organigrama|chart/i,
    },
  },
  {
    id: 'personas',
    name: 'Personas',
    url: '/esgsi/governance/persons/',
    slug: 'personas',
    group: 'Gobierno',
    strategy: 'module_journey',
    tags: ['@gobierno'],
    journey: {
      heading: /persona/i,
      actionButton: /Agregar persona/i,
      tableHint: /RUT|Nombre|Correo/i,
    },
  },
  {
    id: 'roles-responsabilidades',
    name: 'Roles y responsabilidades',
    url: '/esgsi/governance/roles-responsibilities/',
    slug: 'roles-responsabilidades',
    group: 'Gobierno',
    strategy: 'module_journey',
    tags: ['@gobierno'],
    journey: {
      heading: /rol|responsabilidad/i,
      actionButton: /Agregar|Crear|Nuevo/i,
    },
  },

  // ── Riesgos ──
  {
    id: 'amenazas-vulnerabilidades',
    name: 'Identificación de amenazas y vulnerabilidades',
    url: '/esgsi/risk-management/identifying-threats-vulnerabilities/',
    slug: 'amenazas-vulnerabilidades',
    group: 'Riesgos',
    strategy: 'module_journey',
    tags: ['@riesgos'],
    journey: {
      heading: /amenaza|vulnerabilidad|threat/i,
      tableHint: /amenaza|vulnerabilidad|activo/i,
    },
  },
  {
    id: 'inventario-activos',
    name: 'Inventario de activos',
    url: ASSET_INVENTORY_MODULE.url,
    slug: 'inventario-activos',
    group: 'Riesgos',
    strategy: 'doc_flow_full',
    tags: ['@activos', '@riesgos'],
    config: ASSET_INVENTORY_MODULE,
  },
  {
    id: 'matriz-riesgos',
    name: 'Matriz de riesgos',
    url: RISK_MATRIX_MODULE.url,
    slug: 'matriz-riesgos',
    group: 'Riesgos',
    strategy: 'doc_flow_full',
    tags: ['@riesgos'],
    config: RISK_MATRIX_MODULE,
  },
  {
    id: 'riesgos-organizacionales',
    name: 'Riesgos Organizacionales',
    url: '/esgsi/risk-management/organizational-risks/',
    slug: 'riesgos-organizacionales',
    group: 'Riesgos',
    strategy: 'module_journey',
    tags: ['@riesgos'],
    journey: {
      heading: /riesgo.*organizacional|organizational/i,
      tableHint: /riesgo|probabilidad|impacto/i,
    },
  },
  {
    id: 'riesgos-aceptados',
    name: 'Riesgos aceptados',
    url: '/esgsi/risk-management/accepted-risks/',
    slug: 'riesgos-aceptados',
    group: 'Riesgos',
    strategy: 'module_journey',
    tags: ['@riesgos'],
    journey: {
      heading: /aceptado|accepted/i,
      tableHint: /riesgo|acept/i,
    },
  },
  {
    id: 'plan-tratamiento',
    name: 'Plan de Tratamiento de Riesgos',
    url: '/esgsi/risk-treatment/',
    slug: 'plan-tratamiento',
    group: 'Riesgos',
    strategy: 'module_journey',
    tags: ['@riesgos'],
    journey: {
      heading: /tratamiento|treatment|plan/i,
      tableHint: /riesgo|tratamiento|control/i,
    },
  },

  // ── Multi-rol ──
  {
    id: 'flujo-usuario-no-admin',
    name: 'Flujo de Usuarios no admin',
    url: '/esgsi/doc-flow/inbox/',
    slug: 'flujo-usuario-no-admin',
    group: 'Documental',
    strategy: 'multi_role',
    tags: ['@no-admin'],
  },
];

export function catalogDocFlowWithoutDedicatedSpec(): E2eModuleEntry[] {
  return E2E_MODULE_CATALOG.filter(
    (m) => m.strategy === 'doc_flow_full' && m.config && !DOC_FLOW_WITH_DEDICATED_SPEC.has(m.id),
  );
}

export function catalogModuleJourney(): E2eModuleEntry[] {
  return E2E_MODULE_CATALOG.filter((m) => m.strategy === 'module_journey');
}

export function getE2eModule(id: string): E2eModuleEntry | undefined {
  return E2E_MODULE_CATALOG.find((m) => m.id === id);
}

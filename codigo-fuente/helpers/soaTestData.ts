/**
 * soaTestData.ts — Datos de prueba para el módulo SOA
 *
 * Justificaciones y datos pre-generados para completar automáticamente
 * el modal "Completar control A.X.XX" del módulo Controles y SoA.
 *
 * Campos reales del modal (observados 23-Jun-2026):
 *   - Justificación técnica * (textarea, mín 3 palabras)
 *   - Razones de selección * (checkboxes: Requisito legal, Requisito del negocio,
 *                                          Obligación contractual, Evaluación de riesgos)
 *   - Implementación (botón: Implementado / Pendiente)
 *   - Alcance de gobernanza (textarea)
 *   - Políticas de gobernanza (selector — se omite en automatización)
 *   - Responsable de remediación (selector de persona — se omite)
 *   - Notas de remediación (textarea)
 */

import type { SoaControlModalData } from '../pages/SoaPage';

// ── Datos por defecto ──────────────────────────────────────────────────

/** Configuración estándar: aplica, por evaluación de riesgos, pendiente de implementar */
export const SOA_DEFAULT: SoaControlModalData = {
  justification:
    'Control aplicable según evaluación de riesgos realizada. Incluido en el alcance del SGSI conforme a ISO 27001:2022.',
  reasons: ['Evaluación de riesgos', 'Requisito del negocio'],
  implementation: 'Pendiente',
  governanceScope:
    'Aplica a todos los sistemas de información y procesos incluidos en el alcance del SGSI.',
  remediationNotes:
    'Pendiente de implementación formal. Se incluye en el plan de tratamiento de riesgos del SGSI.',
};

/** Configuración para controles ya implementados */
export const SOA_IMPLEMENTED: SoaControlModalData = {
  justification:
    'Control implementado y operativo. Evidencia disponible en la documentación del SGSI.',
  reasons: ['Evaluación de riesgos', 'Requisito del negocio'],
  implementation: 'Implementado',
  governanceScope:
    'Aplica a todos los activos de información dentro del alcance del SGSI.',
  remediationNotes:
    'Implementado. Se realizan revisiones periódicas para verificar efectividad.',
};

/** Configuración mínima (solo campos obligatorios) */
export const SOA_MINIMAL: SoaControlModalData = {
  justification:
    'Aplica por evaluación de riesgos e impacto en el negocio.',
  reasons: ['Evaluación de riesgos'],
  implementation: 'Pendiente',
};

// ── Justificaciones contextuales por dominio ISO 27001 ─────────────────

/**
 * Justificaciones específicas por código o nombre de control.
 * Clave: fragmento del código (A.5, A.6…) o palabra clave del nombre.
 */
export const SOA_JUSTIFICATIONS_BY_DOMAIN: Record<string, Omit<SoaControlModalData, 'reasons' | 'implementation'>> = {
  // A.5 — Políticas de seguridad de la información
  'A.5': {
    justification:
      'Las políticas de seguridad de la información están aprobadas por la Dirección y comunicadas a todo el personal.',
    governanceScope: 'Toda la organización incluida en el alcance del SGSI.',
    remediationNotes: 'Política vigente. Revisión programada para próximo ciclo anual.',
  },
  // A.6 — Controles organizacionales
  'A.6': {
    justification:
      'Los controles organizacionales están definidos en el manual del SGSI y son gestionados por el CISO.',
    governanceScope: 'Aplica a toda la organización y personal con acceso a activos de información.',
    remediationNotes: 'Estructura organizacional de seguridad documentada y operativa.',
  },
  // A.7 — Controles de personas
  'A.7': {
    justification:
      'Los controles de seguridad relacionados con el personal aplican desde la contratación hasta la desvinculación.',
    governanceScope: 'Todo el personal permanente, temporal y proveedores con acceso a sistemas.',
    remediationNotes: 'Procedimientos de incorporación y desvinculación documentados.',
  },
  // A.8 — Controles físicos
  'A.8': {
    justification:
      'Los controles físicos protegen las instalaciones y equipos de la organización contra acceso no autorizado.',
    governanceScope: 'Aplica a todas las instalaciones y centros de procesamiento de datos.',
    remediationNotes: 'Controles físicos instalados. Auditoría anual programada.',
  },
  // A.9 — Controles tecnológicos
  'A.9': {
    justification:
      'Los controles tecnológicos gestionan el acceso lógico y la seguridad de los sistemas de información.',
    governanceScope: 'Todos los sistemas, aplicaciones y servicios en el alcance del SGSI.',
    remediationNotes: 'Controles configurados. Se revisan tras cada cambio de infraestructura.',
  },
  // Palabras clave de nombres de control
  'nube': {
    justification:
      'La organización utiliza servicios en la nube para procesar y almacenar información. Se establecen requisitos de seguridad para proveedores cloud.',
    governanceScope: 'Servicios cloud contratados: almacenamiento, colaboración y aplicaciones SaaS.',
    remediationNotes: 'Contratos cloud revisados. Pendiente evaluación formal de proveedores.',
  },
  'continuidad': {
    justification:
      'La continuidad del negocio es crítica. Se implementan controles para garantizar la disponibilidad de servicios TIC.',
    governanceScope: 'Sistemas y procesos críticos definidos en el BIA.',
    remediationNotes: 'Plan de continuidad documentado. Prueba de recuperación programada.',
  },
  'acceso': {
    justification:
      'El control de accesos es fundamental para proteger la confidencialidad de la información sensible.',
    governanceScope: 'Todos los sistemas de información y aplicaciones del inventario.',
    remediationNotes: 'Revisión de accesos trimestral en progreso.',
  },
  'criptograf': {
    justification:
      'La criptografía protege la confidencialidad e integridad de la información sensible en tránsito y en reposo.',
    governanceScope: 'Aplica a datos clasificados como Confidencial y Secreto.',
    remediationNotes: 'AES-256 para reposo, TLS 1.2+ para tránsito. Inventario de claves pendiente.',
  },
  'incident': {
    justification:
      'La gestión de incidentes permite responder eficazmente ante brechas de seguridad y minimizar el impacto.',
    governanceScope: 'Toda la organización. Coordinado por el equipo de respuesta a incidentes.',
    remediationNotes: 'Proceso de gestión de incidentes documentado. Simulacro anual pendiente.',
  },
  'proveedor': {
    justification:
      'Los proveedores con acceso a información de la organización deben cumplir requisitos de seguridad.',
    governanceScope: 'Proveedores críticos con acceso a sistemas o datos de la organización.',
    remediationNotes: 'Cláusulas de seguridad incorporadas en contratos. Evaluación de riesgos pendiente.',
  },
  'backup': {
    justification:
      'Las copias de seguridad garantizan la recuperación de información ante incidentes o pérdidas de datos.',
    governanceScope: 'Todos los sistemas críticos y datos clasificados.',
    remediationNotes: 'Backup diario operativo. Prueba de restauración mensual pendiente.',
  },
};

/**
 * Obtiene datos contextuales para un control según su código o nombre.
 * Si no hay coincidencia específica, retorna los datos por defecto.
 */
export function getDataForControl(
  controlCode: string,
  controlName?: string
): SoaControlModalData {
  // Buscar por código (A.5, A.6, etc.)
  for (const [key, partial] of Object.entries(SOA_JUSTIFICATIONS_BY_DOMAIN)) {
    if (controlCode.startsWith(key)) {
      return { ...SOA_DEFAULT, ...partial };
    }
  }

  // Buscar por palabras clave en el nombre
  if (controlName) {
    const nameLower = controlName.toLowerCase();
    for (const [keyword, partial] of Object.entries(SOA_JUSTIFICATIONS_BY_DOMAIN)) {
      if (keyword.length > 3 && nameLower.includes(keyword.toLowerCase())) {
        return { ...SOA_DEFAULT, ...partial };
      }
    }
  }

  return SOA_DEFAULT;
}

// ── Escenarios predefinidos ────────────────────────────────────────────

export const SOA_SCENARIOS = {
  /**
   * Todos los controles como "pendiente de implementar".
   * Útil para una primera pasada de configuración.
   */
  firstPass: {
    label: 'Primera configuración (todos pendientes)',
    data: SOA_DEFAULT,
  },

  /**
   * Todos los controles como "implementado".
   * Útil para simular un SGSI maduro.
   */
  allImplemented: {
    label: 'Todo implementado (SGSI maduro)',
    data: SOA_IMPLEMENTED,
  },

  /**
   * Datos mínimos para pasar validación (solo campos obligatorios).
   * Más rápido pero menos detallado.
   */
  minimal: {
    label: 'Mínimo requerido (solo campos obligatorios)',
    data: SOA_MINIMAL,
  },
} as const;

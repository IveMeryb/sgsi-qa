/**
 * incidentRoles.ts — Mapeo de personas/cuentas para el flujo de incidentes
 *
 * Cuentas (.env):
 *   USER_EMAIL / AUTHOR  → admin@ejemplo.test (admin, registra y clasifica)
 *   REVIEWER_EMAIL       → revisor@ejemplo.test (Revisor CISO — F6/F8)
 *   APPROVER_EMAIL       → controlador@ejemplo.test (Controlador — F7)
 *
 * Navegación por rol:
 *   Admin     → Bandeja de Entrada (/list/ tab inbox) para clasificar
 *   No-admin  → Registro de Eventos (/list/ vista propia) para ver sus reportes
 *   Reportar  → /security-events/report/ (formulario común)
 *
 * Personas en gobernanza (búsqueda en combobox al confirmar incidente):
 *   INCIDENT_INVESTIGATOR_SEARCH → fragmento del nombre (ej. felipe)
 *   INCIDENT_REVIEWER_SEARCH     → fragmento del nombre (ej. ivette)
 *   INCIDENT_CONTROLLER_SEARCH   → fragmento del nombre (ej. felipe)
 */

export interface IncidentGovernanceRoles {
  investigator: string;
  reviewer: string;
  controller: string;
}

/** Patrones de búsqueda para asignar personas en el formulario de confirmación */
export function getGovernanceSearchTerms(): IncidentGovernanceRoles {
  return {
    investigator: process.env.INCIDENT_INVESTIGATOR_SEARCH ?? 'felipe',
    reviewer: process.env.INCIDENT_REVIEWER_SEARCH ?? 'ivette',
    controller: process.env.INCIDENT_CONTROLLER_SEARCH ?? 'felipe',
  };
}

/** Emails de las cuentas Playwright por rol de fase */
export const INCIDENT_ACCOUNT_ROLES = {
  admin: process.env.USER_EMAIL ?? '',
  author: process.env.AUTHOR_EMAIL ?? process.env.USER_EMAIL ?? '',
  reviewer: process.env.REVIEWER_EMAIL ?? '',
  approver: process.env.APPROVER_EMAIL ?? '',
} as const;

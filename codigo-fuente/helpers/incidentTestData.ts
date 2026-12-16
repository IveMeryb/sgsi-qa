/**
 * incidentTestData.ts — Datos de prueba para Eventos e Incidentes
 */

import { qaLabel } from './testData';

export type DiscardType =
  | 'Falso Positivo'
  | 'Error de Usuario'
  | 'Evento Menor (Sin Impacto)'
  | 'Duplicado'
  | 'Prueba Técnica / Pentest';

export type SeverityLevel = 'Baja' | 'Media' | 'Alta' | 'Crítica';

export type PerceivedImpact = 'Bajo' | 'Medio' | 'Alto' | 'No estoy seguro';

export interface EventReportData {
  summary: string;
  location: string;
  detectionDetail: string;
  actionTaken: string;
  perceivedImpact?: PerceivedImpact;
}

export interface ConfirmIncidentData {
  justification: string;
  severity: SeverityLevel;
}

export interface DiscardEventData {
  type: DiscardType;
  justification: string;
}

/** Genera datos únicos para registrar un evento */
export function buildEventReport(overrides: Partial<EventReportData> = {}): EventReportData {
  const tag = qaLabel('INC');
  return {
    summary: overrides.summary ?? `[${tag}] Correo sospechoso reportado por QA`,
    location: overrides.location ?? 'Correo corporativo / Oficina central',
    detectionDetail:
      overrides.detectionDetail ??
      'El usuario recibió un correo solicitando credenciales. Se detectó en bandeja de entrada y se reportó de inmediato al equipo SGSI.',
    actionTaken:
      overrides.actionTaken ??
      'No se hizo clic en enlaces. Se avisó al responsable de seguridad y se conservó el correo como evidencia.',
    perceivedImpact: overrides.perceivedImpact ?? 'Medio',
  };
}

export const CONFIRM_DEFAULT: ConfirmIncidentData = {
  justification:
    'El evento cumple criterios de incidente de seguridad. Requiere investigación RCA, asignación de roles SGSI y seguimiento conforme ISO 27001.',
  severity: 'Media',
};

export const DISCARD_DEFAULT: DiscardEventData = {
  type: 'Falso Positivo',
  justification:
    'Tras revisión técnica, se determinó que no constituye incidente de seguridad. Corresponde a actividad legítima mal interpretada.',
};

export const DISCARD_TYPES: DiscardType[] = [
  'Falso Positivo',
  'Error de Usuario',
  'Evento Menor (Sin Impacto)',
  'Duplicado',
  'Prueba Técnica / Pentest',
];

export const RCA_DEFAULT = {
  summary:
    'Análisis preliminar: vector de ataque por correo electrónico. Se identificó intento de phishing dirigido a personal administrativo.',
  rootCause:
    'Falta de filtrado avanzado en gateway de correo y concienciación insuficiente sobre señales de phishing.',
  lessonsLearned:
    'Reforzar campaña de concienciación y revisar reglas antiphishing del proveedor de correo.',
};

export const ACTION_PLAN_DEFAULT = {
  title: 'Acción correctiva QA — Reforzar controles antiphishing',
  description:
    'Implementar reglas adicionales de filtrado, simulación de phishing trimestral y revisión de política de uso de correo.',
  verificationNotes: 'Verificar reducción de reportes similares en 90 días.',
};

export const VALIDATION_DEFAULT = {
  comment:
    'Plan de acción revisado y conforme con controles ISO 27001 A.5.24 y A.8.16. Se autoriza avance a monitoreo de efectividad.',
};

export const EFFECTIVENESS_DEFAULT = {
  dictamen:
    'Las acciones implementadas fueron efectivas. No se registraron reincidencias durante el periodo de observación.',
  lessonsLearned:
    'Mantener simulaciones periódicas y actualizar material de concienciación.',
};

export const CLOSURE_DEFAULT = {
  comment:
    'Incidente cerrado formalmente tras verificar efectividad de las acciones correctivas y documentar lecciones aprendidas.',
};

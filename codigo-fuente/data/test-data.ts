/**
 * test-data.ts — Datos de prueba reutilizables para toda la suite.
 * Centralizar aquí evita duplicación y facilita mantenimiento.
 */

export const USERS = {
  admin: {
    email: process.env.USER_EMAIL!,
    password: process.env.USER_PASSWORD!,
    totpSecret: process.env.TOTP_SECRET!,
  },
  reviewer: {
    email: process.env.REVIEWER_EMAIL ?? '',
    password: process.env.REVIEWER_PASSWORD ?? '',
    totpSecret: process.env.REVIEWER_TOTP_SECRET ?? '',
  },
  approver: {
    email: process.env.APPROVER_EMAIL ?? '',
    password: process.env.APPROVER_PASSWORD ?? '',
    totpSecret: process.env.APPROVER_TOTP_SECRET ?? '',
  },
  author: {
    email: process.env.AUTHOR_EMAIL ?? '',
    password: process.env.AUTHOR_PASSWORD ?? '',
    totpSecret: process.env.AUTHOR_TOTP_SECRET ?? '',
  },
  /** Cuenta con 2+ empresas asociadas — única forma de ejercitar el
   *  selector "Seleccione la empresa" (la cuenta admin solo tiene 1). */
  multiCompany: {
    email: process.env.MULTI_COMPANY_EMAIL ?? '',
    password: process.env.MULTI_COMPANY_PASSWORD ?? '',
    totpSecret: process.env.MULTI_COMPANY_TOTP_SECRET ?? '',
  },
};

export const ASSETS = {
  server: {
    name: 'Servidor de Producción QA',
    type: 'hardware',
    owner: 'Área TI',
    value: 'CRÍTICO',
    description: 'Servidor principal de producción — creado por test automatizado',
  },
  database: {
    name: 'Base de Datos SGSI QA',
    type: 'software',
    owner: 'Área TI',
    value: 'ALTO',
    description: 'Base de datos principal — creado por test automatizado',
  },
};

export const THREATS = {
  ransomware: {
    name: 'Ransomware QA',
    category: 'malware',
    description: 'Amenaza de ransomware — creada por test automatizado',
  },
  insiderThreat: {
    name: 'Amenaza Interna QA',
    category: 'human',
    description: 'Amenaza de usuario interno — creada por test automatizado',
  },
};

export const RISKS = {
  high: {
    name: 'Riesgo Crítico QA',
    description: 'Riesgo de nivel crítico — creado por test automatizado',
    probability: 'ALTA',
    impact: 'ALTO',
    treatment: 'MITIGAR',
  },
  low: {
    name: 'Riesgo Bajo QA',
    description: 'Riesgo de nivel bajo — creado por test automatizado',
    probability: 'BAJA',
    impact: 'BAJO',
    treatment: 'ACEPTAR',
  },
};

export const DOCUMENTS = {
  policy: {
    title: 'Política de Seguridad QA',
    type: 'politica',
    content: 'Contenido de política de seguridad — creado por test automatizado',
  },
  procedure: {
    title: 'Procedimiento de Respaldo QA',
    type: 'procedimiento',
    content: 'Contenido del procedimiento de respaldo — creado por test automatizado',
  },
};

export const KPI_DATA = {
  availability: {
    name: 'Disponibilidad de Sistemas QA',
    formula: '(tiempo_disponible / tiempo_total) * 100',
    target: '99.5',
    period: 'mensual',
  },
};

export const WIZARD_DATA = {
  org: {
    orgName: 'Organización de Prueba QA',
    orgRUT: '76.000.001-1',
    scope: 'Alcance del SGSI para pruebas automatizadas — sistemas de TI del área de desarrollo',
  },
};

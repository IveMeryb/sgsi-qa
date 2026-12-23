/**
 * Carpeta donde se guardan las sesiones (storageState) por rol.
 * Por defecto "auth". Las ejecuciones sobre el prototipo definen AUTH_DIR=auth-mock,
 * de modo que sus sesiones nunca se mezclan con las del ambiente real.
 */
export const AUTH_DIR = process.env.AUTH_DIR ?? 'auth';
export const authFile = (role: string): string => `${AUTH_DIR}/${role}.json`;

import fs from 'fs';
import { authFile } from './authDir';

/** Indica si el archivo de sesión del rol existe y conserva cookies o datos de almacenamiento local (token). */
export function sessionHasCredentials(role: Parameters<typeof authFile>[0]): boolean {
  const file = authFile(role);
  if (!fs.existsSync(file)) return false;
  const session = JSON.parse(fs.readFileSync(file, 'utf-8'));
  const hasCookies = Array.isArray(session.cookies) && session.cookies.length > 0;
  const hasLocalStorage = (session.origins ?? []).some((o: { localStorage?: unknown[] }) => (o.localStorage ?? []).length > 0);
  return hasCookies || hasLocalStorage;
}

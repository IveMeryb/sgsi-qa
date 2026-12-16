/** Prefijo único para datos creados en tests (evita colisiones). */
export function qaTag(prefix = 'QA'): string {
  return `[${prefix}-${Date.now()}]`;
}

export function qaLabel(prefix = 'QA'): string {
  return `${prefix} Auto ${Date.now()}`;
}

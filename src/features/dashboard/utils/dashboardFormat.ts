export function formatDate(value?: string, includeTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  }).format(date);
}

export function formatCount(value?: number) {
  return new Intl.NumberFormat('en-IN').format(Number(value || 0));
}

export function referenceName(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    const reference = value as { name?: string; slug?: string };
    return reference.name || reference.slug || '—';
  }
  return '—';
}

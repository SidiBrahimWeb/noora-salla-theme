export function extractDropdownValue(raw: unknown): string {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (typeof first === 'string') return first.trim();
  if (first && typeof first === 'object' && 'value' in first) {
    const val = (first as { value?: unknown }).value;
    if (typeof val === 'string') return val.trim();
  }
  return '';
}

export function clampNumber(raw: unknown, fallback: number, min: number, max: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function extractImageUrl(raw: unknown): string {
  if (typeof raw === 'string') return raw.trim();
  if (raw && typeof raw === 'object') {
    const obj = raw as { url?: unknown; value?: unknown };
    if (typeof obj.url === 'string') return obj.url.trim();
    if (typeof obj.value === 'string') return obj.value.trim();
  }
  return '';
}

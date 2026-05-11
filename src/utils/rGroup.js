export function toRGroup(value) {
  const normalized = String(value ?? '').trim();
  if (normalized === '1') return '1';
  if (normalized === '2') return '2';
  if (normalized === '3') return '3';
  if (normalized === '4' || normalized === '5' || normalized.includes('延')) return '延45';
  return '延45';
}

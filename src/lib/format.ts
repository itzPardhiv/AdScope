export function formatCurrency(value: number, currency = 'USD', compact = false): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    notation: compact && Math.abs(value) >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: compact && Math.abs(value) >= 10000 ? 1 : value < 100 ? 2 : 0,
    minimumFractionDigits: !compact && value < 100 ? 2 : 0,
  }).format(value);
}

export function formatNumber(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('en-US', {
    notation: compact && Math.abs(value) >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: compact && Math.abs(value) >= 10000 ? 1 : 0,
  }).format(value);
}

export function formatPercent(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

export function formatRatio(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(2)}x`;
}

export function formatDelta(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

export function formatShortDate(iso: string): string {
  const dt = new Date(`${iso}T00:00:00Z`);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function formatRelativeTime(iso: string | null): string {
  if (!iso) return 'Never';
  const dt = new Date(iso);
  const diffMin = Math.round((new Date('2026-12-19T06:14:27Z').getTime() - dt.getTime()) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.round(diffHr / 24);
  return `${diffDays}d ago`;
}

export function formatMetricValue(
  value: number,
  format: 'currency' | 'number' | 'percent' | 'ratio',
  currency = 'USD',
  compact = false,
): string {
  switch (format) {
    case 'currency':
      return formatCurrency(value, currency, compact);
    case 'percent':
      return formatPercent(value);
    case 'ratio':
      return formatRatio(value);
    default:
      return formatNumber(value, compact);
  }
}

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

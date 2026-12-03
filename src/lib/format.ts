// Sonar — formatting helpers.

export function formatUsd(value: number | null | undefined, opts: { compact?: boolean } = {}): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (opts.compact) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(value);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: value < 1 ? 6 : 2,
  }).format(value);
}

export function formatPct(value: number | null | undefined, opts: { signed?: boolean } = {}): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const sign = opts.signed && value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
}

export function formatAge(hours: number | null | undefined): string {
  if (hours === null || hours === undefined) return 'unknown age';
  if (hours < 24) return `${Math.round(hours)} hour${hours >= 1.5 ? 's' : ''} old`;
  const days = hours / 24;
  if (days < 30) return `${Math.round(days)} day${days >= 1.5 ? 's' : ''} old`;
  const months = days / 30;
  if (months < 12) return `${Math.round(months)} month${months >= 1.5 ? 's' : ''} old`;
  return `${(months / 12).toFixed(1)} years old`;
}

export function shortAddress(address: string, size = 4): string {
  if (address.length <= size * 2 + 3) return address;
  return `${address.slice(0, size)}…${address.slice(-size)}`;
}

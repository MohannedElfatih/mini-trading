const PLACEHOLDER = '—';

function isValid(value: number): boolean {
  return typeof value === 'number' && Number.isFinite(value);
}

export function formatCurrency(value: number, currency = 'USD'): string {
  if (!isValid(value)) return PLACEHOLDER;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatSignedDelta(value: number, currency = 'USD'): string {
  if (!isValid(value)) return PLACEHOLDER;
  const rounded = Math.round(value * 100) / 100;
  if (rounded === 0) return formatCurrency(0, currency);
  const body = formatCurrency(Math.abs(rounded), currency);
  return `${rounded > 0 ? '+' : '-'}${body}`;
}

export function formatPercent(value: number, includeSign = true): string {
  if (!isValid(value)) return PLACEHOLDER;
  const rounded = Math.round(value * 100) / 100;
  const body = `${Math.abs(rounded).toFixed(2)}%`;
  if (rounded === 0) return body;
  if (rounded < 0) return `-${body}`;
  return includeSign ? `+${body}` : body;
}

const COMPACT_UNITS: ReadonlyArray<readonly [number, string]> = [
  [1e12, 'T'],
  [1e9, 'B'],
  [1e6, 'M'],
  [1e3, 'K'],
];

export function formatCompactNumber(value: number): string {
  if (!isValid(value)) return PLACEHOLDER;
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  for (const [threshold, suffix] of COMPACT_UNITS) {
    if (abs >= threshold) {
      const digits = suffix === 'K' ? 1 : 2;
      return `${sign}${(abs / threshold).toFixed(digits)}${suffix}`;
    }
  }
  return `${sign}${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(abs)}`;
}

export function formatCompactCurrency(value: number, currency = 'USD'): string {
  if (!isValid(value)) return PLACEHOLDER;
  const symbol =
    new Intl.NumberFormat('en-US', { style: 'currency', currency })
      .formatToParts(0)
      .find((p) => p.type === 'currency')?.value ?? '';
  const body = formatCompactNumber(Math.abs(value));
  return `${value < 0 ? '-' : ''}${symbol}${body}`;
}

export function formatVolume(value: number): string {
  return formatCompactNumber(value);
}

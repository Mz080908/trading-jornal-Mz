import type { Pair, Result, Direction } from '../types';

/** Instruments and the multiplier used to turn (price delta x size) into P&L. */
export const PAIRS: Pair[] = ['EURUSD', 'GBPUSD', 'EURGBP', 'DJ30', 'BTC', 'ETH'];

export const PAIR_META: Record<
  Pair,
  { label: string; unit: string; unitLong: string; multiplier: number; decimals: number }
> = {
  EURUSD: { label: 'EUR/USD', unit: 'lot', unitLong: 'lots (100k units)', multiplier: 100_000, decimals: 5 },
  GBPUSD: { label: 'GBP/USD', unit: 'lot', unitLong: 'lots (100k units)', multiplier: 100_000, decimals: 5 },
  EURGBP: { label: 'EUR/GBP', unit: 'lot', unitLong: 'lots (100k units)', multiplier: 127_000, decimals: 5 },
  DJ30: { label: 'DJ30', unit: 'ctr', unitLong: 'contracts ($1 / point)', multiplier: 1, decimals: 1 },
  BTC: { label: 'BTC', unit: 'BTC', unitLong: 'coins', multiplier: 1, decimals: 2 },
  ETH: { label: 'ETH', unit: 'ETH', unitLong: 'coins', multiplier: 1, decimals: 3 },
};

export const DIRECTION_LABEL: Record<Direction, string> = { long: 'Long', short: 'Short' };
export const RESULT_LABEL: Record<Result, string> = { win: 'Win', loss: 'Loss', be: 'BE' };

const CURRENCY = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const CURRENCY_PRECISE = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function money(v: number, precise = false): string {
  const f = Math.abs(v) >= 1000 || !precise ? CURRENCY : CURRENCY_PRECISE;
  return f.format(Number.isFinite(v) ? v : 0);
}

export function signedMoney(v: number): string {
  const s = money(Math.abs(v), true);
  return v > 0 ? `+${s}` : v < 0 ? `-${s}` : s;
}

export function pct(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  return `${(v * 100).toFixed(digits)}%`;
}

export function num(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  return v.toFixed(digits);
}

/** "2026-09-30T14:30" -> Date (no timezone shift, treated as local) */
export function parseTradeDate(value: string): Date {
  const [d, t = '00:00'] = value.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [hh, mm] = t.split(':').map(Number);
  return new Date(y, (m || 1) - 1, day || 1, hh || 0, mm || 0, 0, 0);
}

export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function fmtDate(value: string, style: 'short' | 'long' = 'short'): string {
  const d = parseTradeDate(value);
  if (style === 'long') {
    return `${DAYS_LONG[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
  }
  return `${DAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function fmtTime(value: string): string {
  const d = parseTradeDate(value);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function fmtDateTime(value: string): string {
  return `${fmtDate(value)} · ${fmtTime(value)}`;
}

/** start-of-day for the given period, or the custom range boundaries */
export function periodBounds(
  period: string,
  custom: { from: string; to: string },
  now = new Date(),
): { from: Date; to: Date } {
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  if (period === 'today') return { from: startOfDay(now), to: endOfDay(now) };

  if (period === 'week') {
    const day = now.getDay(); // 0 = Sunday
    const diff = day === 0 ? 6 : day - 1; // week starts Monday
    const from = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff));
    return { from, to: endOfDay(now) };
  }

  if (period === 'month') {
    return {
      from: new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0),
      to: endOfDay(now),
    };
  }

  const [fy, fm, fd] = (custom.from || toISODate(now)).split('-').map(Number);
  const [ty, tm, td] = (custom.to || toISODate(now)).split('-').map(Number);
  return {
    from: new Date(fy, (fm || 1) - 1, fd || 1, 0, 0, 0, 0),
    to: new Date(ty, (tm || 1) - 1, td || 1, 23, 59, 59, 999),
  };
}

export function relativeDay(value: string, now = new Date()): string {
  const d = parseTradeDate(value);
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(d)) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 1 && diff < 7) return DAYS_LONG[d.getDay()];
  return fmtDate(value);
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

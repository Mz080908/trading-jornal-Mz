import { type CustomRange, type Direction, type Filters, type Pair, type Result, type Settings, type Trade } from './types';
import { computePnl, classify } from './lib/calc';
import { uid as makeId } from './lib/format';

const TRADES_KEY = 'trading-journal.trades.v1';
const SETTINGS_KEY = 'trading-journal.settings.v1';

const DEFAULT_SETTINGS: Settings = { theme: 'dark', targetRR: 2, maxTradesPerDay: 3, maxRiskPct: 2 };

const DEFAULT_FILTERS: Filters = {
  pairs: [],
  directions: [],
  results: [],
  period: 'month',
  custom: { from: '', to: '' },
  search: '',
};

export interface NewTradeInput {
  datetime: string;
  pair: Pair;
  direction: Direction;
  entry: number;
  exit: number;
  size: number;
  riskAmount?: number;
  rr?: number;
  tags: string[];
  strategy?: string;
  notes?: string;
  lesson?: string;
  manualPnl?: number;
}

export function composeTrade(input: NewTradeInput, id = makeId()): Trade {
  const stub = { pair: input.pair, direction: input.direction, entry: input.entry, exit: input.exit, size: input.size };
  const pnl =
    input.manualPnl !== undefined && !Number.isNaN(input.manualPnl) ? input.manualPnl : computePnl(stub);
  return {
    id,
    datetime: input.datetime,
    pair: input.pair,
    direction: input.direction,
    entry: input.entry,
    exit: input.exit,
    size: input.size,
    riskAmount: input.riskAmount,
    rr: input.rr,
    pnl: Math.round(pnl * 100) / 100,
    result: classify(pnl),
    tags: input.tags,
    strategy: input.strategy,
    notes: input.notes,
    lesson: input.lesson,
  };
}

export function loadTrades(): Trade[] {
  try {
    const raw = localStorage.getItem(TRADES_KEY);
    if (!raw) return seedIfEmpty();
    const arr = JSON.parse(raw) as Trade[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveTrades(trades: Trade[]): void {
  try {
    localStorage.setItem(TRADES_KEY, JSON.stringify(trades));
  } catch {
    /* storage full — ignore */
  }
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

export function defaultFilters(): Filters {
  return { ...DEFAULT_FILTERS, custom: { from: '', to: '' } };
}

export function matchesFilters(t: Trade, f: Filters, from: Date, to: Date): boolean {
  if (f.pairs.length && !f.pairs.includes(t.pair)) return false;
  if (f.directions.length && !f.directions.includes(t.direction)) return false;
  if (f.results.length && !f.results.includes(t.result)) return false;
  const ts = new Date(t.datetime).getTime();
  if (ts < from.getTime() || ts > to.getTime()) return false;
  if (f.search.trim()) {
    const q = f.search.trim().toLowerCase();
    const hay = [t.pair, t.strategy ?? '', t.notes ?? '', t.lesson ?? '', ...t.tags].join(' ').toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

export function emptyFilters(f: Filters): Filters {
  void f;
  return defaultFilters();
}

export function exportKey(): string {
  return TRADES_KEY;
}

/** A tiny realistic sample so the dashboard & charts are alive on first run. */
function seedIfEmpty(): Trade[] {
  const seed: Trade[] = [
    { id: makeId(), datetime: daysAgo(26, 9, 15), pair: 'EURUSD', direction: 'long', entry: 1.1215, exit: 1.1278, size: 0.5, riskAmount: 120, pnl: 315, result: 'win', tags: ['london-breakout'], strategy: 'London breakout', notes: 'Clean retest of overnight high, D1 aligned.', lesson: 'Wait for the retest, not the first push.' },
    { id: makeId(), datetime: daysAgo(25, 14, 40), pair: 'GBPUSD', direction: 'short', entry: 1.3352, exit: 1.3311, size: 0.4, riskAmount: 110, pnl: 164, result: 'win', tags: ['ny-reversal'], strategy: 'NY reversal', notes: 'Exhaustion wick + M15 shift.', lesson: '' },
    { id: makeId(), datetime: daysAgo(22, 10, 5), pair: 'EURUSD', direction: 'long', entry: 1.1331, exit: 1.13, size: 0.7, riskAmount: 180, pnl: -217, result: 'loss', tags: ['fomo'], strategy: 'London breakout', notes: 'Chased the move, no retest.', lesson: 'No setup, no trade. FOMO entry.' },
    { id: makeId(), datetime: daysAgo(19, 8, 30), pair: 'DJ30', direction: 'long', entry: 45210, exit: 45480, size: 1, riskAmount: 150, pnl: 270, result: 'win', tags: ['trend-ride'], strategy: 'Index trend ride', notes: 'Held through the cash open.', lesson: 'Let winners run when structure holds.' },
    { id: makeId(), datetime: daysAgo(19, 13, 20), pair: 'DJ30', direction: 'long', entry: 45520, exit: 45440, size: 2, riskAmount: 260, pnl: -160, result: 'loss', tags: ['revenge'], strategy: 'Index trend ride', notes: 'Doubled size right after the winner, late entry.', lesson: 'Size follows the plan, not the mood.' },
    { id: makeId(), datetime: daysAgo(15, 9, 45), pair: 'GBPUSD', direction: 'long', entry: 1.3271, exit: 1.3344, size: 0.5, riskAmount: 130, pnl: 365, result: 'win', tags: ['london-breakout'], strategy: 'London breakout', notes: 'Textbook setup, 1:2.8.', lesson: '' },
    { id: makeId(), datetime: daysAgo(12, 21, 10), pair: 'BTC', direction: 'short', entry: 97400, exit: 95800, size: 0.05, riskAmount: 100, pnl: 80, result: 'win', tags: ['range-fade'], strategy: 'Range fade', notes: 'Range top with funding flip.', lesson: '' },
    { id: makeId(), datetime: daysAgo(9, 10, 0), pair: 'EURGBP', direction: 'short', entry: 0.8385, exit: 0.8401, size: 0.6, riskAmount: 140, pnl: -122, result: 'loss', tags: ['news'], strategy: 'News fade', notes: 'Traded into CPI, spread ate the stop.', lesson: 'No trades 15 min around red news.' },
    { id: makeId(), datetime: daysAgo(6, 8, 50), pair: 'ETH', direction: 'long', entry: 3410, exit: 3545, size: 0.8, riskAmount: 120, pnl: 108, result: 'win', tags: ['breakout'], strategy: 'Crypto breakout', notes: 'BTC leading, ETH lagging — long the laggard.', lesson: 'Relative strength works in crypto too.' },
    { id: makeId(), datetime: daysAgo(3, 14, 15), pair: 'EURUSD', direction: 'short', entry: 1.1402, exit: 1.1402, size: 0.4, riskAmount: 100, pnl: 0, result: 'be', tags: ['breakeven-stop'], strategy: 'NY reversal', notes: 'Moved to BE, wicked out, then ran without me.', lesson: 'BE too early chokes good trades.' },
    { id: makeId(), datetime: daysAgo(1, 9, 5), pair: 'GBPUSD', direction: 'short', entry: 1.3418, exit: 1.3362, size: 0.5, riskAmount: 130, pnl: 280, result: 'win', tags: ['london-breakout'], strategy: 'London breakout', notes: 'Cleanest trade of the month.', lesson: '' },
    { id: makeId(), datetime: daysAgo(0, 11, 30), pair: 'EURUSD', direction: 'long', entry: 1.1377, exit: 1.1361, size: 0.5, riskAmount: 120, pnl: -80, result: 'loss', tags: ['chop'], strategy: 'London breakout', notes: 'Chop before US data, should have waited.', lesson: 'Flat into known chop.' },
  ];
  saveTrades(seed);
  localStorage.setItem('trading-journal.seeded.v1', '1');
  return seed;
}

function daysAgo(days: number, hh: number, mm: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hh, mm, 0, 0);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export type { CustomRange, Direction, Filters, Pair, Result, Settings, Trade };

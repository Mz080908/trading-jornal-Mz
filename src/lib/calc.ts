import type { Direction, Pair, Result, Trade } from '../types';
import { PAIR_META } from './format';

/**
 * Realised P&L in account currency.
 * FX majors: (exit - entry) x size x 100k  (long) / reversed (short)
 * EURGBP:    pip value in GBP -> USD at 1.27
 * DJ30:      $1 per point per contract
 * Crypto:    1 coin per unit
 */
export function computePnl(t: Pick<Trade, 'pair' | 'direction' | 'entry' | 'exit' | 'size'>): number {
  const meta = PAIR_META[t.pair];
  const dir = t.direction === 'long' ? 1 : -1;
  const raw = (t.exit - t.entry) * t.size * dir;
  if (t.pair === 'EURGBP') return raw * meta.multiplier;
  return raw * meta.multiplier;
}

export function classify(pnl: number, epsilon = 0.005): Result {
  if (pnl > epsilon) return 'win';
  if (pnl < -epsilon) return 'loss';
  return 'be';
}

/** Reward:risk ratio for a trade, when risk amount is known. */
export function tradeRR(t: Trade): number | null {
  if (t.rr && t.rr > 0) return t.rr;
  if (!t.riskAmount || t.riskAmount <= 0) return null;
  const reward = Math.abs(t.pnl);
  if (reward <= 0) return null;
  return reward / t.riskAmount;
}

export interface Metrics {
  trades: number;
  wins: number;
  losses: number;
  breakeven: number;
  pnl: number;
  winRate: number;
  avgWin: number;
  avgLoss: number;
  profitFactor: number;
  best: Trade | null;
  worst: Trade | null;
  expectancy: number;
  byPair: { pair: Pair; trades: number; pnl: number; winRate: number }[];
  byDirection: { direction: Direction; trades: number; pnl: number; winRate: number }[];
  /** cumulative pnl in chronological order, for the equity curve */
  equity: { label: string; value: number; pnl: number }[];
}

export function computeMetrics(trades: Trade[]): Metrics {
  const sorted = [...trades].sort((a, b) => a.datetime.localeCompare(b.datetime));
  const wins = sorted.filter((t) => t.result === 'win');
  const losses = sorted.filter((t) => t.result === 'loss');
  const grossWin = wins.reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));

  let cum = 0;
  const equity = sorted.map((t) => {
    cum += t.pnl;
    return { label: t.datetime.slice(5, 10), value: cum, pnl: t.pnl };
  });

  const byPairMap = new Map<Pair, { trades: number; pnl: number; wins: number }>();
  const byDirMap = new Map<Direction, { trades: number; pnl: number; wins: number }>();
  for (const t of sorted) {
    const p = byPairMap.get(t.pair) ?? { trades: 0, pnl: 0, wins: 0 };
    p.trades += 1;
    p.pnl += t.pnl;
    if (t.result === 'win') p.wins += 1;
    byPairMap.set(t.pair, p);

    const d = byDirMap.get(t.direction) ?? { trades: 0, pnl: 0, wins: 0 };
    d.trades += 1;
    d.pnl += t.pnl;
    if (t.result === 'win') d.wins += 1;
    byDirMap.set(t.direction, d);
  }

  const tradesN = sorted.length;
  return {
    trades: tradesN,
    wins: wins.length,
    losses: losses.length,
    breakeven: sorted.filter((t) => t.result === 'be').length,
    pnl: sorted.reduce((s, t) => s + t.pnl, 0),
    winRate: tradesN ? wins.length / tradesN : 0,
    avgWin: wins.length ? grossWin / wins.length : 0,
    avgLoss: losses.length ? grossLoss / losses.length : 0,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : grossWin > 0 ? Infinity : 0,
    best: wins.length ? wins.reduce((a, b) => (a.pnl > b.pnl ? a : b)) : null,
    worst: losses.length ? losses.reduce((a, b) => (a.pnl < b.pnl ? a : b)) : null,
    expectancy: tradesN ? sorted.reduce((s, t) => s + t.pnl, 0) / tradesN : 0,
    byPair: [...byPairMap.entries()].map(([pair, v]) => ({
      pair,
      trades: v.trades,
      pnl: v.pnl,
      winRate: v.trades ? v.wins / v.trades : 0,
    })),
    byDirection: [...byDirMap.entries()].map(([direction, v]) => ({
      direction,
      trades: v.trades,
      pnl: v.pnl,
      winRate: v.trades ? v.wins / v.trades : 0,
    })),
    equity,
  };
}

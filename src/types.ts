export type Pair = 'EURUSD' | 'GBPUSD' | 'EURGBP' | 'DJ30' | 'BTC' | 'ETH';
export type Direction = 'long' | 'short';
export type Result = 'win' | 'loss' | 'be';

export interface Trade {
  id: string;
  /** local datetime, value of <input type="datetime-local"> => "YYYY-MM-DDTHH:mm" */
  datetime: string;
  pair: Pair;
  direction: Direction;
  entry: number;
  exit: number;
  /** lots (FX), contracts (DJ30) or coins (crypto) */
  size: number;
  /** optional amount risked, in account currency */
  riskAmount?: number;
  /** optional manual reward:risk ratio (e.g. 2 => 1:2) */
  rr?: number;
  /** realised P&L in account currency. auto-computed, may be overridden */
  pnl: number;
  result: Result;
  tags: string[];
  strategy?: string;
  notes?: string;
  lesson?: string;
}

export type PeriodKey = 'today' | 'week' | 'month' | 'custom';

export interface CustomRange {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export interface Filters {
  pairs: Pair[];
  directions: Direction[];
  results: Result[];
  period: PeriodKey;
  custom: CustomRange;
  search: string;
}

export interface Settings {
  theme: 'dark' | 'light';
  accountSize?: number;
  /** preferred risk:reward target used by the coach */
  targetRR: number;
  /** max trades per day before the coach flags overtrading */
  maxTradesPerDay: number;
  /** max % of account risked per trade before flagged */
  maxRiskPct: number;
}

export type InsightKind = 'warning' | 'positive' | 'suggestion';

export interface Insight {
  id: string;
  kind: InsightKind;
  title: string;
  body: string;
  metric?: string;
}

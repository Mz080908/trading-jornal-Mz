// Verify core math + insights against the seed data, using the real source modules.
import { pathToFileURL } from 'node:url';

// minimal browser shims so the logic modules can run under node
const store = { _d: {} };
globalThis.localStorage = {
  getItem(k) { return store._d[k] ?? null; },
  setItem(k, v) { store._d[k] = String(v); },
  removeItem(k) { delete store._d[k]; },
};
globalThis.window = { addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) };
globalThis.document = { documentElement: { classList: { toggle() {} }, style: {} } };

const base = pathToFileURL(process.cwd() + '/src/').href;
const { composeTrade, loadTrades } = await import(base + 'store.ts');
const { computeMetrics, computePnl, classify } = await import(base + 'lib/calc.ts');
const { generateInsights } = await import(base + 'lib/insights.ts');
const { periodBounds } = await import(base + 'lib/format.ts');
const { tradesToCsv, parseCsv } = await import(base + 'lib/csv.ts');

let pass = 0;
let fail = 0;
const ok = (name, cond, extra = '') => {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('FAIL  ' + name + ' ' + extra); }
};

// ---- P&L math ----
const fx = computePnl({ pair: 'EURUSD', direction: 'long', entry: 1.1215, exit: 1.1278, size: 0.5 });
ok('EURUSD long 0.5 lot = +315', Math.abs(fx - 315) < 0.01, fx);
const fxShort = computePnl({ pair: 'EURUSD', direction: 'short', entry: 1.1278, exit: 1.1215, size: 0.5 });
ok('EURUSD short 1.1278->1.1215 = +315 (price fell)', Math.abs(fxShort - 315) < 0.01, fxShort);
const eurgbp = computePnl({ pair: 'EURGBP', direction: 'short', entry: 0.8385, exit: 0.8401, size: 0.6 });
ok('EURGBP short 0.6 = -121.92', Math.abs(eurgbp + 121.92) < 0.2, eurgbp);
const dj = computePnl({ pair: 'DJ30', direction: 'long', entry: 45210, exit: 45480, size: 1 });
ok('DJ30 long 1 contract = +270', Math.abs(dj - 270) < 0.01, dj);
const btc = computePnl({ pair: 'BTC', direction: 'short', entry: 97400, exit: 95800, size: 0.05 });
ok('BTC short 0.05 = +80', Math.abs(btc - 80) < 0.01, btc);
ok('classify win', classify(10) === 'win');
ok('classify loss', classify(-10) === 'loss');
ok('classify be', classify(0) === 'be');

// ---- seed + metrics ----
const trades = loadTrades();
ok('seed has 12 trades', trades.length === 12, trades.length);
const m = computeMetrics(trades);
ok('metrics trades = 12', m.trades === 12, m.trades);
ok('metrics wins = 7', m.wins === 7, m.wins);
ok('metrics losses = 4', m.losses === 4, m.losses);
ok('metrics be = 1', m.breakeven === 1, m.breakeven);
const expectedPnl = trades.reduce((s, t) => s + t.pnl, 0);
ok('metrics pnl = sum', Math.abs(m.pnl - expectedPnl) < 0.01, m.pnl);
ok('win rate = 7/12', Math.abs(m.winRate - 7 / 12) < 1e-9, m.winRate);
ok('best trade = 365', m.best?.pnl === 365, m.best?.pnl);
ok('worst trade = -217', m.worst?.pnl === -217, m.worst?.pnl);
ok('equity last = total pnl', Math.abs(m.equity[m.equity.length - 1].value - expectedPnl) < 0.01);
ok('byPair has 6 pairs', m.byPair.length === 6, m.byPair.length);
ok('byDirection has 2', m.byDirection.length === 2, m.byDirection.length);

// ---- period bounds ----
const b = periodBounds('today', { from: '', to: '' });
ok('today from is midnight', b.from.getHours() === 0 && b.from.getMinutes() === 0);
ok('today to is end of day', b.to.getHours() === 23 && b.to.getMinutes() === 59);
const w = periodBounds('week', { from: '', to: '' });
ok('week starts Monday', w.from.getDay() === 1, w.from.getDay());
const mo = periodBounds('month', { from: '', to: '' });
ok('month starts day 1', mo.from.getDate() === 1);
const c = periodBounds('custom', { from: '2026-09-01', to: '2026-09-30' });
ok('custom from', c.from.getTime() === new Date(2026, 8, 1).getTime());
ok('custom to', c.to.getTime() === new Date(2026, 8, 30, 23, 59, 59, 999).getTime());

// ---- insights ----
const settings = { theme: 'dark', targetRR: 2, maxTradesPerDay: 3, maxRiskPct: 2, accountSize: 10000 };
const ins = generateInsights(trades, settings);
ok('insights generated', ins.length > 0, ins.length);
ok('insights have kinds', ins.every((i) => ['warning', 'positive', 'suggestion'].includes(i.kind)));
ok('insights have titles+body', ins.every((i) => i.title.length > 0 && i.body.length > 0));
const kinds = new Set(ins.map((i) => i.kind));
console.log('  insight kinds:', [...kinds].join(', '), '| count:', ins.length);
ins.forEach((i) => console.log('   [' + i.kind + '] ' + i.title + (i.metric ? ' (' + i.metric + ')' : '')));

// ---- CSV round trip ----
const csv = tradesToCsv(trades);
const { trades: parsed, skipped } = parseCsv(csv);
ok('csv round trip count', parsed.length === trades.length, parsed.length + ' skipped ' + skipped);
ok('csv round trip pnl preserved', Math.abs(parsed.reduce((s, t) => s + t.pnl, 0) - expectedPnl) < 0.01);

// ---- composeTrade auto pnl ----
const t = composeTrade({ datetime: '2026-09-30T10:00', pair: 'GBPUSD', direction: 'long', entry: 1.3, exit: 1.31, size: 1, tags: ['a', 'b'] });
ok('composeTrade auto pnl = 1000', Math.abs(t.pnl - 1000) < 0.01, t.pnl);
ok('composeTrade result win', t.result === 'win');
ok('composeTrade tags', t.tags.length === 2);

// ---- warning paths ----
const lossStreak = [
  { id: '1', datetime: '2026-09-01T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
  { id: '2', datetime: '2026-09-02T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
  { id: '3', datetime: '2026-09-03T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
  { id: '4', datetime: '2026-09-04T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
  { id: '5', datetime: '2026-09-05T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
];
const warnIns = generateInsights(lossStreak, settings);
ok('streak warning fires', warnIns.some((i) => i.kind === 'warning' && /losses in a row/.test(i.title)));
ok('pair repetition suggestion fires', warnIns.some((i) => /Repeating EUR\/USD/.test(i.title)));

const revenge = [
  { id: '1', datetime: '2026-09-01T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
  { id: '2', datetime: '2026-09-01T11:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 2, pnl: -200, result: 'loss', tags: [] },
];
ok('revenge trading warning fires', generateInsights(revenge, settings).some((i) => /revenge/i.test(i.title)));

const overtrade = Array.from({ length: 6 }, (_, i) => ({
  id: String(i),
  datetime: `2026-09-01T${String(9 + i).padStart(2, '0')}:00`,
  pair: 'EURUSD',
  direction: 'long',
  entry: 1,
  exit: 1.1,
  size: 1,
  pnl: 10,
  result: 'win',
  tags: [],
}));
ok('overtrading warning fires', generateInsights(overtrade, settings).some((i) => /Overtrading/.test(i.title)));

const lowRR = [
  { id: '1', datetime: '2026-09-01T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.05, size: 1, riskAmount: 100, pnl: 50, result: 'win', tags: [] },
  { id: '2', datetime: '2026-09-02T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.05, size: 1, riskAmount: 100, pnl: 50, result: 'win', tags: [] },
  { id: '3', datetime: '2026-09-03T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.05, size: 1, riskAmount: 100, pnl: 50, result: 'win', tags: [] },
];
ok('low R:R warning fires', generateInsights(lowRR, settings).some((i) => /Negative expectancy/.test(i.title)));

const bigRisk = [
  { id: '1', datetime: '2026-09-01T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.1, size: 1, riskAmount: 500, pnl: 100, result: 'win', tags: [] },
  { id: '2', datetime: '2026-09-02T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.1, size: 1, riskAmount: 500, pnl: 100, result: 'win', tags: [] },
  { id: '3', datetime: '2026-09-03T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.1, size: 1, riskAmount: 500, pnl: 100, result: 'win', tags: [] },
];
ok('high risk warning fires', generateInsights(bigRisk, settings).some((i) => /Risk per trade too high/.test(i.title)));

const friday = [
  { id: '1', datetime: '2026-09-04T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
  { id: '2', datetime: '2026-09-11T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
];
ok('weekday suggestion fires', generateInsights(friday, settings).some((i) => /Fridays/.test(i.title)));

const hotStreak = [
  { id: '1', datetime: '2026-09-01T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.1, size: 1, pnl: 100, result: 'win', tags: [] },
  { id: '2', datetime: '2026-09-02T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.1, size: 1, pnl: 100, result: 'win', tags: [] },
  { id: '3', datetime: '2026-09-03T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 1.1, size: 1, pnl: 100, result: 'win', tags: [] },
  { id: '4', datetime: '2026-09-04T10:00', pair: 'EURUSD', direction: 'long', entry: 1, exit: 0.9, size: 1, pnl: -100, result: 'loss', tags: [] },
];
ok('give-back warning fires', generateInsights(hotStreak, settings).some((i) => /Gave back profits/.test(i.title)));

const highWin = Array.from({ length: 6 }, (_, i) => ({
  id: String(i),
  datetime: `2026-09-0${i + 1}T10:00`,
  pair: 'EURUSD',
  direction: 'long',
  entry: 1,
  exit: 1.1,
  size: 1,
  pnl: 100,
  result: 'win',
  tags: [],
}));
ok('high win rate praise fires', generateInsights(highWin, settings).some((i) => /High win rate/.test(i.title)));

ok('empty trades -> no insights', generateInsights([], settings).length === 0);
ok('single trade -> no insights', generateInsights([highWin[0]], settings).length === 0);

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);

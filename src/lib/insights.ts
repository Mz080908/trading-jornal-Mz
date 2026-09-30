import type { Insight, Settings, Trade } from '../types';
import { PAIRS, PAIR_META } from './format';
import { computeMetrics, tradeRR } from './calc';

function dayKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/**
 * Rule-based trading coach. Reads the filtered trade list and produces
 * concise, actionable feedback: warnings, positive reinforcement, suggestions.
 */
export function generateInsights(trades: Trade[], settings: Settings): Insight[] {
  const out: Insight[] = [];
  if (trades.length < 2) return out;

  const sorted = [...trades].sort((a, b) => a.datetime.localeCompare(b.datetime));
  const m = computeMetrics(sorted);
  const push = (kind: Insight['kind'], title: string, body: string, metric?: string) =>
    out.push({ id: `${kind}-${out.length}-${title}`, kind, title, body, metric });

  // ---- average R:R -------------------------------------------------------
  const rrs = sorted.map(tradeRR).filter((r): r is number => r !== null);
  if (rrs.length >= 3) {
    const avg = rrs.reduce((s, r) => s + r, 0) / rrs.length;
    if (avg < 1) {
      push(
        'warning',
        'Negative expectancy on paper',
        `Your average R:R is 1:${avg.toFixed(1)} — you are risking more than you aim to make. Only trade setups that offer at least 1:${settings.targetRR}.`,
        `1:${avg.toFixed(1)}`,
      );
    } else if (avg < settings.targetRR) {
      push(
        'suggestion',
        'Raise your R:R bar',
        `Your average R:R is 1:${avg.toFixed(1)}. Try focusing on setups with at least 1:${settings.targetRR} — even a small improvement compounds fast.`,
        `1:${avg.toFixed(1)}`,
      );
    } else {
      push(
        'positive',
        'Solid risk:reward discipline',
        `You are consistently taking 1:${avg.toFixed(1)} setups. That is the kind of edge that survives losing streaks.`,
        `1:${avg.toFixed(1)}`,
      );
    }
  }

  // ---- overtrading -------------------------------------------------------
  const perDay = new Map<string, number>();
  for (const t of sorted) {
    const k = dayKey(new Date(t.datetime));
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }
  const busiest = [...perDay.entries()].sort((a, b) => b[1] - a[1])[0];
  const avgPerDay = sorted.length / Math.max(1, perDay.size);
  if (busiest && busiest[1] >= settings.maxTradesPerDay + 2) {
    push(
      'warning',
      'Overtrading detected',
      `You took ${busiest[1]} trades on ${busiest[0].split('-').reverse().join('/')} — well above your ${settings.maxTradesPerDay}/day guideline. Fewer, better trades usually win.`,
      `${busiest[1]} trades`,
    );
  } else if (avgPerDay > settings.maxTradesPerDay) {
    push(
      'suggestion',
      'Consider trading less',
      `You average ${avgPerDay.toFixed(1)} trades per day. Being more selective often improves both win rate and P&L.`,
      `${avgPerDay.toFixed(1)}/day`,
    );
  } else if (perDay.size >= 3) {
    push(
      'positive',
      'Disciplined trade count',
      `You stay near ${settings.maxTradesPerDay} trades per day or fewer. Patience is a real edge.`,
      `${avgPerDay.toFixed(1)}/day`,
    );
  }

  // ---- risk management ---------------------------------------------------
  const accountSize = settings.accountSize;
  if (accountSize && accountSize > 0) {
    const risks = sorted
      .map((t) => (t.riskAmount ? (t.riskAmount / accountSize) * 100 : null))
      .filter((r): r is number => r !== null);
    if (risks.length >= 3) {
      const avgRisk = risks.reduce((s, r) => s + r, 0) / risks.length;
      const maxRisk = Math.max(...risks);
      if (maxRisk > settings.maxRiskPct * 1.5) {
        push(
          'warning',
          'Risk per trade too high',
          `One trade risked ${maxRisk.toFixed(1)}% of your account. Above ${settings.maxRiskPct}% per trade, a normal losing streak can do real damage.`,
          `${maxRisk.toFixed(1)}%`,
        );
      } else if (avgRisk <= settings.maxRiskPct) {
        push(
          'positive',
          'Good risk management',
          `You risk about ${avgRisk.toFixed(1)}% per trade on average — inside your ${settings.maxRiskPct}% rule. Keep it there.`,
          `${avgRisk.toFixed(1)}%`,
        );
      }
    }
  }

  // ---- losing streaks & pair repetition ---------------------------------
  let streak = 0;
  let maxLossStreak = 0;
  let curPair: string | null = null;
  let curLen = 0;
  let maxPairLen = 0;
  let worstPairRun: string | null = null;
  for (const t of sorted) {
    if (t.result === 'loss') {
      streak += 1;
      maxLossStreak = Math.max(maxLossStreak, streak);
      if (curPair === t.pair) curLen += 1;
      else {
        curPair = t.pair;
        curLen = 1;
      }
      if (curLen > maxPairLen) {
        maxPairLen = curLen;
        worstPairRun = curPair;
      }
    } else {
      streak = 0;
      curPair = null;
      curLen = 0;
    }
  }
  if (maxLossStreak >= 4) {
    push(
      'warning',
      `${maxLossStreak} losses in a row`,
      `You hit a ${maxLossStreak}-trade losing streak. Consider reducing size or taking a short break — streaks like this are where accounts break.`,
      `${maxLossStreak} losses`,
    );
  }
  if (maxPairLen >= 4 && worstPairRun) {
    push(
      'suggestion',
      `Repeating ${PAIR_META[worstPairRun as keyof typeof PAIR_META]?.label ?? worstPairRun} after losses`,
      `You traded the same pair ${maxPairLen} times in a row during a losing run. Step away from that pair until you find a clean setup.`,
      `${maxPairLen}x ${worstPairRun}`,
    );
  }

  // ---- revenge trading: size jump after a loss ---------------------------
  let revenge: { after: Trade; trade: Trade } | null = null;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i - 1].result === 'loss' && sorted[i].size > sorted[i - 1].size * 1.5) {
      revenge = { after: sorted[i - 1], trade: sorted[i] };
      break;
    }
  }
  if (revenge) {
    push(
      'warning',
      'Possible revenge trade',
      `After a loss on ${revenge.after.pair} you increased size ${(revenge.trade.size / revenge.after.size).toFixed(1)}x on ${revenge.trade.pair}. Size should follow the plan, not the emotion.`,
      `${(revenge.trade.size / revenge.after.size).toFixed(1)}x size`,
    );
  }

  // ---- big loss after a winning streak -----------------------------------
  let winRun = 0;
  let bigAfterWin: Trade | null = null;
  for (const t of sorted) {
    if (t.result === 'win') {
      winRun += 1;
    } else if (t.result === 'loss' && winRun >= 3) {
      bigAfterWin = t;
      break;
    } else {
      winRun = 0;
    }
  }
  if (bigAfterWin) {
    push(
      'warning',
      'Gave back profits after a hot streak',
      `After ${winRun >= 3 ? winRun : 3}+ wins you took a loss on ${bigAfterWin.pair}. Protect profits: move stops to break-even once a trade moves in your favour.`,
      bigAfterWin.pair,
    );
  }

  // ---- best / worst pair -------------------------------------------------
  if (m.byPair.length >= 2) {
    const best = [...m.byPair].sort((a, b) => b.pnl - a.pnl)[0];
    const worst = [...m.byPair].sort((a, b) => a.pnl - b.pnl)[0];
    if (best.pnl > 0 && worst.pnl < 0 && best.pair !== worst.pair) {
      push(
        'suggestion',
        `Best on ${PAIR_META[best.pair].label}, worst on ${PAIR_META[worst.pair].label}`,
        `Your best performance was on ${PAIR_META[best.pair].label} this period. Focus more on that pair and review what is different about your ${PAIR_META[worst.pair].label} trades.`,
        `${best.pair} ${best.pnl >= 0 ? '+' : ''}${Math.round(best.pnl)}`,
      );
    }
  }

  // ---- day-of-week pattern ----------------------------------------------
  const perWeekday = new Map<number, { n: number; pnl: number }>();
  for (const t of sorted) {
    const d = new Date(t.datetime).getDay();
    const v = perWeekday.get(d) ?? { n: 0, pnl: 0 };
    v.n += 1;
    v.pnl += t.pnl;
    perWeekday.set(d, v);
  }
  const worstDay = [...perWeekday.entries()]
    .filter(([, v]) => v.n >= 2)
    .sort((a, b) => a[1].pnl / a[1].n - b[1].pnl / b[1].n)[0];
  if (worstDay && worstDay[1].pnl < 0) {
    const names = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
    push(
      'suggestion',
      `You tend to overtrade on ${names[worstDay[0]]}`,
      `Your average result on ${names[worstDay[0]]} is negative. Be more selective that day — or skip it entirely.`,
      names[worstDay[0]],
    );
  }

  // ---- win rate praise ---------------------------------------------------
  if (m.trades >= 5 && m.winRate >= 0.6) {
    push(
      'positive',
      'High win rate period',
      `You won ${Math.round(m.winRate * 100)}% of ${m.trades} trades in this period. Whatever you are doing — write it down and repeat it.`,
      `${Math.round(m.winRate * 100)}%`,
    );
  }

  // ---- consistency -------------------------------------------------------
  if (m.trades >= 5 && m.profitFactor >= 1.5) {
    push(
      'positive',
      'Consistent edge',
      `Profit factor of ${m.profitFactor.toFixed(2)} over ${m.trades} trades shows a repeatable edge. Avoid changing your process now.`,
      `${m.profitFactor.toFixed(2)}`,
    );
  }

  const order = { warning: 0, suggestion: 1, positive: 2 };
  return out.sort((a, b) => order[a.kind] - order[b.kind]).slice(0, 8);
}

export const ALL_PAIRS = PAIRS;

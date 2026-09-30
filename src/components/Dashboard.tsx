import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Trade } from '../types';
import { computeMetrics, type Metrics } from '../lib/calc';
import { PAIR_META, money, num, pct, signedMoney } from '../lib/format';
import { Card, SectionHeader } from './ui';
import { IconChart, IconTarget, IconTrophy, IconWallet } from './icons';

const tooltipStyle = {
  background: 'var(--surface)',
  border: '1px solid var(--border-strong)',
  borderRadius: 14,
  fontSize: 13,
  boxShadow: 'var(--shadow)',
  color: 'var(--text)',
};

function MetricCard({
  label,
  value,
  sub,
  tone,
  icon,
  delay = 0,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: 'pos' | 'neg' | 'neutral';
  icon?: ReactNode;
  delay?: number;
}) {
  const color =
    tone === 'pos' ? 'var(--success)' : tone === 'neg' ? 'var(--danger)' : 'var(--text)';
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="card p-4 sm:p-5"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[0.78rem] font-medium text-muted">{label}</span>
        {icon && <span style={{ color: 'var(--faint)' }}>{icon}</span>}
      </div>
      <div className="text-xl sm:text-2xl font-bold tabnum tracking-tight" style={{ color }}>
        {value}
      </div>
      {sub && <div className="text-xs text-faint mt-1 tabnum">{sub}</div>}
    </motion.div>
  );
}

export function Dashboard({ trades }: { trades: Trade[] }) {
  const m: Metrics = useMemo(() => computeMetrics(trades), [trades]);

  const pairData = useMemo(
    () =>
      m.byPair
        .map((p) => ({ name: PAIR_META[p.pair].label, pnl: Math.round(p.pnl * 100) / 100, trades: p.trades }))
        .sort((a, b) => b.pnl - a.pnl),
    [m],
  );

  const dirData = useMemo(
    () =>
      m.byDirection.map((d) => ({
        name: d.direction === 'long' ? 'Long' : 'Short',
        pnl: Math.round(d.pnl * 100) / 100,
        winRate: Math.round(d.winRate * 100),
        trades: d.trades,
      })),
    [m],
  );

  const winRateData = useMemo(() => {
    const wins = m.wins;
    const losses = m.losses;
    const be = m.breakeven;
    const total = Math.max(1, wins + losses + be);
    return [
      { name: 'Wins', value: wins, pct: wins / total, color: 'var(--success)' },
      { name: 'Losses', value: losses, pct: losses / total, color: 'var(--danger)' },
      { name: 'Break-even', value: be, pct: be / total, color: 'var(--faint)' },
    ].filter((d) => d.value > 0);
  }, [m]);

  const equityData = useMemo(() => {
    if (m.equity.length === 0) return [{ label: 'Start', value: 0, pnl: 0 }];
    return m.equity;
  }, [m]);

  const pnlTone = m.pnl > 0 ? 'pos' : m.pnl < 0 ? 'neg' : 'neutral';

  return (
    <div className="space-y-5">
      {/* summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <MetricCard
          label="Net P&L"
          value={signedMoney(m.pnl)}
          sub={`${m.trades} trade${m.trades === 1 ? '' : 's'}`}
          tone={pnlTone}
          icon={<IconWallet size={18} />}
        />
        <MetricCard
          label="Win rate"
          value={pct(m.winRate)}
          sub={`${m.wins}W · ${m.losses}L · ${m.breakeven}BE`}
          tone={m.winRate >= 0.5 ? 'pos' : m.winRate >= 0.4 ? 'neutral' : 'neg'}
          icon={<IconTarget size={18} />}
          delay={0.05}
        />
        <MetricCard
          label="Profit factor"
          value={m.profitFactor === Infinity ? '∞' : num(m.profitFactor, 2)}
          sub={`avg win ${money(m.avgWin)} · avg loss ${money(m.avgLoss)}`}
          tone={m.profitFactor >= 1.5 ? 'pos' : m.profitFactor >= 1 ? 'neutral' : 'neg'}
          icon={<IconChart size={18} />}
          delay={0.1}
        />
        <MetricCard
          label="Expectancy / trade"
          value={signedMoney(m.expectancy)}
          sub={m.best ? `best ${signedMoney(m.best.pnl)} · worst ${signedMoney(m.worst?.pnl ?? 0)}` : '—'}
          tone={m.expectancy > 0 ? 'pos' : m.expectancy < 0 ? 'neg' : 'neutral'}
          icon={<IconTrophy size={18} />}
          delay={0.15}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-5">
        {/* equity curve */}
        <Card className="xl:col-span-2" pad={false}>
          <div className="p-5 sm:p-6 pb-2">
            <SectionHeader
              title="Equity curve"
              sub="Cumulative P&L over the selected period"
              action={
                <span className="text-sm font-bold tabnum" style={{ color: pnlTone === 'pos' ? 'var(--success)' : pnlTone === 'neg' ? 'var(--danger)' : 'var(--muted)' }}>
                  {signedMoney(m.pnl)}
                </span>
              }
            />
          </div>
          <div className="h-64 sm:h-72 px-2 pb-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityData} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: 'var(--faint)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={28}
                />
                <YAxis
                  tick={{ fill: 'var(--faint)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                  tickFormatter={(v: number) => money(v)}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [money(Number(value)), 'Equity']}
                  labelFormatter={(l) => `Trade on ${l}`}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="var(--accent)"
                  strokeWidth={2.4}
                  fill="url(#eq)"
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* win rate donut */}
        <Card pad={false}>
          <div className="p-5 sm:p-6 pb-2">
            <SectionHeader title="Win / Loss split" sub="Share of closed trades" />
          </div>
          <div className="h-56 sm:h-64 px-2 pb-4">
            {winRateData.length === 0 ? (
              <div className="h-full grid place-items-center text-sm text-faint">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={winRateData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="62%"
                    outerRadius="88%"
                    paddingAngle={3}
                    strokeWidth={0}
                  >
                    {winRateData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, name) => [`${value} trades`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="px-5 pb-5 flex flex-wrap gap-x-4 gap-y-1.5">
            {winRateData.map((d) => (
              <span key={d.name} className="flex items-center gap-1.5 text-xs text-muted">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                {d.name} <span className="font-semibold tabnum text-ink">{Math.round(d.pct * 100)}%</span>
              </span>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
        {/* pair performance */}
        <Card pad={false}>
          <div className="p-5 sm:p-6 pb-2">
            <SectionHeader title="Performance by pair" sub="Net P&L per instrument" />
          </div>
          <div className="h-60 sm:h-64 px-2 pb-4">
            {pairData.length === 0 ? (
              <div className="h-full grid place-items-center text-sm text-faint">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pairData} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'var(--muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--faint)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                    tickFormatter={(v: number) => money(v)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) => [money(Number(value)), 'P&L']}
                    cursor={{ fill: 'var(--surface-3)' }}
                  />
                  <Bar dataKey="pnl" radius={[8, 8, 0, 0]} maxBarSize={44}>
                    {pairData.map((d) => (
                      <Cell key={d.name} fill={d.pnl >= 0 ? 'var(--success)' : 'var(--danger)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        {/* direction performance */}
        <Card pad={false}>
          <div className="p-5 sm:p-6 pb-2">
            <SectionHeader title="Performance by direction" sub="Long vs short" />
          </div>
          <div className="h-60 sm:h-64 px-2 pb-4">
            {dirData.length === 0 ? (
              <div className="h-full grid place-items-center text-sm text-faint">No data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dirData} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 6" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: 'var(--muted)', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: 'var(--faint)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={56}
                    tickFormatter={(v: number) => money(v)}
                  />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value, name) => [name === 'pnl' ? money(Number(value)) : `${value}%`, name === 'pnl' ? 'P&L' : 'Win rate']}
                    cursor={{ fill: 'var(--surface-3)' }}
                  />
                  <Bar dataKey="pnl" radius={[8, 8, 0, 0]} maxBarSize={56}>
                    {dirData.map((d) => (
                      <Cell key={d.name} fill={d.pnl >= 0 ? 'var(--accent)' : 'var(--danger)'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="px-5 pb-5 flex flex-wrap gap-x-4 gap-y-1.5">
            {dirData.map((d) => (
              <span key={d.name} className="flex items-center gap-1.5 text-xs text-muted">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.pnl >= 0 ? 'var(--accent)' : 'var(--danger)' }} />
                {d.name} <span className="font-semibold tabnum text-ink">{d.winRate}% win</span>
                <span className="text-faint">· {d.trades} trades</span>
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

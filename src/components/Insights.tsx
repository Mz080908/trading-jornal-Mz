import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { Insight, Settings, Trade } from '../types';
import { generateInsights } from '../lib/insights';
import { EmptyState } from './ui';
import { IconAlert, IconBulb, IconCheck, IconSpark } from './icons';

const TONE: Record<Insight['kind'], { color: string; bg: string; icon: ReactNode }> = {
  warning: { color: 'var(--danger)', bg: 'var(--danger-soft)', icon: <IconAlert size={18} /> },
  positive: { color: 'var(--success)', bg: 'var(--success-soft)', icon: <IconCheck size={18} /> },
  suggestion: { color: 'var(--accent)', bg: 'var(--accent-soft)', icon: <IconBulb size={18} /> },
};

export function Insights({ trades, settings }: { trades: Trade[]; settings: Settings }) {
  const insights = useMemo(() => generateInsights(trades, settings), [trades, settings]);

  if (insights.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={<IconSpark size={30} />}
          title="Not enough data yet"
          body="Log a few more trades in the selected period and your personal coaching notes will show up here."
        />
      </div>
    );
  }

  const warnings = insights.filter((i) => i.kind === 'warning').length;
  const positives = insights.filter((i) => i.kind === 'positive').length;

  return (
    <div className="space-y-4">
      <div className="card p-4 sm:p-5 flex items-center gap-4 flex-wrap">
        <div
          className="w-11 h-11 rounded-2xl grid place-items-center shrink-0"
          style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
        >
          <IconSpark size={22} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-[0.95rem]">Smart Insights</div>
          <div className="text-xs text-muted mt-0.5">
            {insights.length} note{insights.length === 1 ? '' : 's'} from your journal — written like a
            trading coach, not a spreadsheet.
          </div>
        </div>
        <div className="flex gap-2">
          <span className="badge badge-win">
            <IconCheck size={12} /> {positives} good
          </span>
          {warnings > 0 && (
            <span className="badge badge-loss">
              <IconAlert size={12} /> {warnings} to fix
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {insights.map((ins, i) => {
          const tone = TONE[ins.kind];
          return (
            <motion.div
              key={ins.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: Math.min(i * 0.05, 0.4) }}
              className="card p-4 sm:p-5 flex gap-3.5"
              style={{ borderColor: `color-mix(in srgb, ${tone.color} 30%, var(--border))` }}
            >
              <div
                className="w-9 h-9 rounded-xl grid place-items-center shrink-0"
                style={{ background: tone.bg, color: tone.color }}
              >
                {tone.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h4 className="font-semibold text-[0.92rem] leading-snug">{ins.title}</h4>
                  {ins.metric && (
                    <span className="text-xs font-bold tabnum shrink-0" style={{ color: tone.color }}>
                      {ins.metric}
                    </span>
                  )}
                </div>
                <p className="text-[0.83rem] text-muted mt-1.5 leading-relaxed">{ins.body}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

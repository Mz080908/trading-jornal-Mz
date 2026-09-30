import { useEffect, useMemo, useState } from 'react';
import type { Direction, Filters, Pair, PeriodKey, Result, Trade } from '../types';
import { PAIRS, PAIR_META, toISODate } from '../lib/format';
import { Segmented } from './ui';
import { IconClose, IconSearch } from './icons';

interface Props {
  filters: Filters;
  onChange: (f: Filters) => void;
  trades: Trade[];
}

const PERIODS: { value: PeriodKey; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'custom', label: 'Custom' },
];

function toggle<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

export function FilterPanel({ filters, onChange, trades }: Props) {
  const [draft, setDraft] = useState<Filters>(filters);
  const [mobile, setMobile] = useState(false);

  useEffect(() => setDraft(filters), [filters]);

  const activeCount =
    draft.pairs.length + draft.directions.length + draft.results.length + (draft.search ? 1 : 0);

  const apply = (next: Filters) => {
    setDraft(next);
    onChange(next);
  };

  const content = (
    <div className="space-y-5">
      <div>
        <label className="label">Period</label>
        <Segmented
          value={draft.period}
          options={PERIODS}
          onChange={(v) => apply({ ...draft, period: v })}
        />
        {draft.period === 'custom' && (
          <div className="grid grid-cols-2 gap-3 mt-3">
            <div>
              <label className="label">From</label>
              <input
                type="date"
                className="input"
                value={draft.custom.from}
                onChange={(e) => apply({ ...draft, custom: { ...draft.custom, from: e.target.value } })}
              />
            </div>
            <div>
              <label className="label">To</label>
              <input
                type="date"
                className="input"
                value={draft.custom.to}
                onChange={(e) => apply({ ...draft, custom: { ...draft.custom, to: e.target.value } })}
              />
            </div>
          </div>
        )}
      </div>

      <div>
        <label className="label">Pair</label>
        <div className="flex flex-wrap gap-2">
          {PAIRS.map((p: Pair) => (
            <button
              key={p}
              className="chip"
              data-active={draft.pairs.includes(p)}
              onClick={() => apply({ ...draft, pairs: toggle(draft.pairs, p) })}
            >
              {PAIR_META[p].label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Direction</label>
        <div className="flex flex-wrap gap-2">
          {(['long', 'short'] as Direction[]).map((d) => (
            <button
              key={d}
              className="chip"
              data-active={draft.directions.includes(d)}
              onClick={() => apply({ ...draft, directions: toggle(draft.directions, d) })}
            >
              {d === 'long' ? '▲ Long' : '▼ Short'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Result</label>
        <div className="flex flex-wrap gap-2">
          {(['win', 'loss', 'be'] as Result[]).map((r) => (
            <button
              key={r}
              className="chip"
              data-active={draft.results.includes(r)}
              onClick={() => apply({ ...draft, results: toggle(draft.results, r) })}
            >
              {r === 'win' ? 'Win' : r === 'loss' ? 'Loss' : 'Break-even'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label">Search</label>
        <div className="relative">
          <span
            className="absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--faint)' }}
          >
            <IconSearch size={16} />
          </span>
          <input
            className="input"
            style={{ paddingLeft: 38 }}
            placeholder="Strategy, tag, note…"
            value={draft.search}
            onChange={(e) => apply({ ...draft, search: e.target.value })}
          />
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <button
          className="text-sm font-medium"
          style={{ color: 'var(--accent)' }}
          onClick={() =>
            apply({
              pairs: [],
              directions: [],
              results: [],
              period: 'month',
              custom: { from: '', to: '' },
              search: '',
            })
          }
        >
          Reset all
        </button>
        <span className="text-xs text-faint">
          {trades.length} trade{trades.length === 1 ? '' : 's'} match
        </span>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop: inline panel */}
      <div className="hidden lg:block">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Filters</h3>
            {activeCount > 0 && (
              <span
                className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                {activeCount} active
              </span>
            )}
          </div>
          {content}
        </div>
      </div>

      {/* Mobile: bottom sheet */}
      <div className="lg:hidden">
        <button
          className="btn btn-soft w-full"
          onClick={() => {
            setMobile(true);
            setDraft(filters);
          }}
        >
          Filters {activeCount > 0 && `(${activeCount})`}
        </button>
        {mobile && (
          <>
            <div className="scrim" onClick={() => setMobile(false)} />
            <div className="sheet">
              <div className="sheet-grab" />
              <div className="flex items-center justify-between px-5 pt-2 pb-3">
                <h2 className="section-title">Filters</h2>
                <button className="btn btn-ghost btn-icon" onClick={() => setMobile(false)} aria-label="Close filters">
                  <IconClose size={16} />
                </button>
              </div>
              <div className="overflow-y-auto px-5 pb-6">{content}</div>
              <div className="px-5 pb-5 pt-2">
                <button className="btn btn-primary w-full btn-lg" onClick={() => setMobile(false)}>
                  Show {trades.length} trade{trades.length === 1 ? '' : 's'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export function useDefaultCustomRange(): { from: string; to: string } {
  return useMemo(() => {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    return { from: toISODate(from), to: toISODate(now) };
  }, []);
}

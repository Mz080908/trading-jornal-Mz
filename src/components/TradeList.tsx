import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { Trade } from '../types';
import { PAIR_META, fmtDateTime, fmtTime, num, relativeDay, signedMoney } from '../lib/format';
import { Badge, EmptyState } from './ui';
import { IconArrowDown, IconArrowUp, IconEdit, IconEmpty, IconTrash } from './icons';

interface Props {
  trades: Trade[];
  onEdit: (t: Trade) => void;
  onDelete: (t: Trade) => void;
  onAdd: () => void;
}

type SortKey = 'datetime' | 'pair' | 'pnl';

export function TradeList({ trades, onEdit, onDelete, onAdd }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('datetime');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const arr = [...trades];
    arr.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'datetime') cmp = a.datetime.localeCompare(b.datetime);
      else if (sortKey === 'pair') cmp = a.pair.localeCompare(b.pair);
      else cmp = a.pnl - b.pnl;
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [trades, sortKey, sortDir]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(k);
      setSortDir(k === 'datetime' ? 'desc' : 'desc');
    }
  };

  if (trades.length === 0) {
    return (
      <Card>
        <EmptyState
          icon={<IconEmpty size={30} />}
          title="No trades here yet"
          body="Log your first trade to start building your journal. Your stats and insights will appear here."
          action={
            <button className="btn btn-primary" onClick={onAdd}>
              + Add your first trade
            </button>
          }
        />
      </Card>
    );
  }

  const SortHeader = ({ k, label, className = '' }: { k: SortKey; label: string; className?: string }) => (
    <th className={className} style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSort(k)}>
      <span className="inline-flex items-center gap-1">
        {label}
        {sortKey === k && <span style={{ color: 'var(--accent)' }}>{sortDir === 'asc' ? '↑' : '↓'}</span>}
      </span>
    </th>
  );

  return (
    <>
      {/* ------------------------- desktop table ------------------------- */}
      <Card pad={false} className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table">
            <thead>
              <tr>
                <SortHeader k="datetime" label="Date" />
                <SortHeader k="pair" label="Pair" />
                <th>Dir</th>
                <th style={{ textAlign: 'right' }}>Entry</th>
                <th style={{ textAlign: 'right' }}>Exit</th>
                <th style={{ textAlign: 'right' }}>Size</th>
                <SortHeader k="pnl" label="P&L" className="text-right" />
                <th>Result</th>
                <th>Tags</th>
                <th style={{ width: 90 }} />
              </tr>
            </thead>
            <tbody>
              {sorted.map((t) => (
                <tr key={t.id}>
                  <td className="whitespace-nowrap">
                    <div className="font-medium text-[0.88rem]">{relativeDay(t.datetime)}</div>
                    <div className="text-xs text-faint tabnum">{fmtTime(t.datetime)}</div>
                  </td>
                  <td className="font-semibold whitespace-nowrap">{PAIR_META[t.pair].label}</td>
                  <td>
                    <span
                      className="inline-flex items-center gap-1 text-xs font-bold"
                      style={{ color: t.direction === 'long' ? 'var(--success)' : 'var(--danger)' }}
                    >
                      {t.direction === 'long' ? <IconArrowUp size={13} /> : <IconArrowDown size={13} />}
                      {t.direction === 'long' ? 'L' : 'S'}
                    </span>
                  </td>
                  <td className="text-right tabnum">{num(t.entry, PAIR_META[t.pair].decimals)}</td>
                  <td className="text-right tabnum">{num(t.exit, PAIR_META[t.pair].decimals)}</td>
                  <td className="text-right tabnum text-muted">{num(t.size, 2)}</td>
                  <td
                    className="text-right font-bold tabnum"
                    style={{ color: t.pnl > 0 ? 'var(--success)' : t.pnl < 0 ? 'var(--danger)' : 'var(--muted)' }}
                  >
                    {signedMoney(t.pnl)}
                  </td>
                  <td>
                    <Badge tone={t.result === 'win' ? 'win' : t.result === 'loss' ? 'loss' : 'be'}>
                      {t.result === 'win' ? 'Win' : t.result === 'loss' ? 'Loss' : 'BE'}
                    </Badge>
                  </td>
                  <td>
                    <div className="flex flex-wrap gap-1 max-w-[180px]">
                      {t.tags.slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="text-[0.68rem] font-medium px-1.5 py-0.5 rounded-md"
                          style={{ background: 'var(--surface-3)', color: 'var(--muted)' }}
                        >
                          {tag}
                        </span>
                      ))}
                      {t.tags.length > 2 && (
                        <span className="text-[0.68rem] text-faint">+{t.tags.length - 2}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="flex gap-1 justify-end">
                      <button className="btn btn-ghost btn-icon" style={{ minWidth: 34, minHeight: 34, padding: 7 }} onClick={() => onEdit(t)} aria-label="Edit trade">
                        <IconEdit size={15} />
                      </button>
                      <button className="btn btn-ghost btn-icon" style={{ minWidth: 34, minHeight: 34, padding: 7, color: 'var(--danger)' }} onClick={() => setConfirmId(t.id)} aria-label="Delete trade">
                        <IconTrash size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* ------------------------- mobile cards -------------------------- */}
      <div className="md:hidden space-y-3">
        {sorted.map((t, i) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(i * 0.03, 0.3) }}
            className="card p-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold">{PAIR_META[t.pair].label}</span>
                  <span
                    className="inline-flex items-center gap-0.5 text-[0.7rem] font-bold"
                    style={{ color: t.direction === 'long' ? 'var(--success)' : 'var(--danger)' }}
                  >
                    {t.direction === 'long' ? <IconArrowUp size={12} /> : <IconArrowDown size={12} />}
                    {t.direction === 'long' ? 'LONG' : 'SHORT'}
                  </span>
                  <Badge tone={t.result === 'win' ? 'win' : t.result === 'loss' ? 'loss' : 'be'}>
                    {t.result === 'win' ? 'Win' : t.result === 'loss' ? 'Loss' : 'BE'}
                  </Badge>
                </div>
                <div className="text-xs text-faint mt-1 tabnum">{fmtDateTime(t.datetime)}</div>
              </div>
              <div
                className="text-lg font-bold tabnum shrink-0"
                style={{ color: t.pnl > 0 ? 'var(--success)' : t.pnl < 0 ? 'var(--danger)' : 'var(--muted)' }}
              >
                {signedMoney(t.pnl)}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 mt-3 text-center">
              {[
                { l: 'Entry', v: num(t.entry, PAIR_META[t.pair].decimals) },
                { l: 'Exit', v: num(t.exit, PAIR_META[t.pair].decimals) },
                { l: `Size (${PAIR_META[t.pair].unit})`, v: num(t.size, 2) },
              ].map((x) => (
                <div key={x.l} className="card-flat py-2">
                  <div className="text-[0.65rem] text-faint font-medium">{x.l}</div>
                  <div className="text-sm font-semibold tabnum mt-0.5">{x.v}</div>
                </div>
              ))}
            </div>

            {(t.strategy || t.tags.length > 0) && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {t.strategy && (
                  <span className="text-[0.7rem] font-semibold px-2 py-0.5 rounded-lg" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
                    {t.strategy}
                  </span>
                )}
                {t.tags.map((tag) => (
                  <span key={tag} className="text-[0.7rem] font-medium px-2 py-0.5 rounded-lg" style={{ background: 'var(--surface-3)', color: 'var(--muted)' }}>
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {t.notes && (
              <p className="text-xs text-muted mt-3 leading-relaxed" style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                {t.notes}
              </p>
            )}

            <div className="flex gap-2 mt-3 pt-3" style={{ borderTop: '1px solid var(--border)' }}>
              <button className="btn btn-soft flex-1" onClick={() => onEdit(t)}>
                <IconEdit size={15} /> Edit
              </button>
              <button className="btn btn-danger flex-1" onClick={() => setConfirmId(t.id)}>
                <IconTrash size={15} /> Delete
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* delete confirmation */}
      {confirmId && (
        <>
          <div className="scrim" onClick={() => setConfirmId(null)} />
          <div role="alertdialog" aria-modal="true" className="dialog" style={{ width: 'min(400px, calc(100vw - 32px))' }}>
            <div className="p-6">
              <h3 className="text-base font-bold mb-2">Delete this trade?</h3>
              <p className="text-sm text-muted leading-relaxed">
                This will permanently remove the trade from your journal. This action cannot be undone.
              </p>
            </div>
            <div className="px-6 pb-6 flex gap-3 justify-end">
              <button className="btn btn-ghost" onClick={() => setConfirmId(null)}>
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  const t = trades.find((x) => x.id === confirmId);
                  if (t) onDelete(t);
                  setConfirmId(null);
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function Card({ children, className = '', pad = true }: { children: ReactNode; className?: string; pad?: boolean }) {
  return <div className={`card ${pad ? 'p-5 sm:p-6' : ''} ${className}`}>{children}</div>;
}

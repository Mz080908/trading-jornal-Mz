import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { Trade } from '../types';
import { composeTrade, type NewTradeInput } from '../store';
import { PAIRS, PAIR_META, num } from '../lib/format';
import { Modal } from './ui';
import { IconCheck } from './icons';

interface Props {
  open: boolean;
  onClose: () => void;
  onSave: (t: Trade) => void;
  editing?: Trade | null;
}

const nowLocal = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

const toNum = (s: string): number | undefined => {
  if (s.trim() === '') return undefined;
  const n = Number(s.replace(/,/g, '.'));
  return Number.isFinite(n) ? n : undefined;
};

export function TradeForm({ open, onClose, onSave, editing }: Props) {
  const [datetime, setDatetime] = useState(nowLocal());
  const [pair, setPair] = useState<string>('EURUSD');
  const [direction, setDirection] = useState<'long' | 'short'>('long');
  const [entry, setEntry] = useState('');
  const [exit, setExit] = useState('');
  const [size, setSize] = useState('');
  const [riskAmount, setRiskAmount] = useState('');
  const [rr, setRr] = useState('');
  const [tags, setTags] = useState('');
  const [strategy, setStrategy] = useState('');
  const [notes, setNotes] = useState('');
  const [lesson, setLesson] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editing) {
      setDatetime(editing.datetime);
      setPair(editing.pair);
      setDirection(editing.direction);
      setEntry(String(editing.entry));
      setExit(String(editing.exit));
      setSize(String(editing.size));
      setRiskAmount(editing.riskAmount != null ? String(editing.riskAmount) : '');
      setRr(editing.rr != null ? String(editing.rr) : '');
      setTags(editing.tags.join(', '));
      setStrategy(editing.strategy ?? '');
      setNotes(editing.notes ?? '');
      setLesson(editing.lesson ?? '');
    } else {
      setDatetime(nowLocal());
      setPair('EURUSD');
      setDirection('long');
      setEntry('');
      setExit('');
      setSize('');
      setRiskAmount('');
      setRr('');
      setTags('');
      setStrategy('');
      setNotes('');
      setLesson('');
    }
  }, [open, editing]);

  const meta = PAIR_META[pair as keyof typeof PAIR_META] ?? PAIR_META.EURUSD;
  const e = toNum(entry);
  const x = toNum(exit);
  const s = toNum(size);
  const livePnl =
    e !== undefined && x !== undefined && s !== undefined && s > 0
      ? composeTrade({
          datetime,
          pair: pair as Trade['pair'],
          direction,
          entry: e,
          exit: x,
          size: s,
          tags: [],
        }).pnl
      : null;

  const submit = () => {
    if (!datetime) return setError('Date & time is required.');
    if (e === undefined || e <= 0) return setError('Enter a valid entry price.');
    if (x === undefined || x < 0) return setError('Enter a valid exit price.');
    if (s === undefined || s <= 0) return setError('Enter a valid position size.');

    const input: NewTradeInput = {
      datetime,
      pair: pair as Trade['pair'],
      direction,
      entry: e,
      exit: x,
      size: s,
      riskAmount: toNum(riskAmount),
      rr: toNum(rr),
      tags: tags
        .split(/[,;]/)
        .map((t) => t.trim())
        .filter(Boolean),
      strategy: strategy.trim() || undefined,
      notes: notes.trim() || undefined,
      lesson: lesson.trim() || undefined,
    };
    onSave(composeTrade(input, editing?.id));
    onClose();
  };

  const field = (label: string, node: ReactNode, hint?: string) => (
    <div>
      <label className="label">{label}</label>
      {node}
      {hint && <p className="text-[0.72rem] text-faint mt-1.5">{hint}</p>}
    </div>
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit trade' : 'Log a trade'}
      wide
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={submit}>
            <IconCheck size={16} /> {editing ? 'Save changes' : 'Add trade'}
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {field('Date & time', (
          <input
            type="datetime-local"
            className="input"
            value={datetime}
            onChange={(ev) => setDatetime(ev.target.value)}
          />
        ))}

        {field('Pair', (
          <select className="select" value={pair} onChange={(ev) => setPair(ev.target.value)}>
            {PAIRS.map((p) => (
              <option key={p} value={p}>
                {PAIR_META[p].label}
              </option>
            ))}
          </select>
        ))}

        {field('Direction', (
          <div className="grid grid-cols-2 gap-2">
            {(['long', 'short'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDirection(d)}
                className="btn btn-lg"
                style={{
                  background:
                    direction === d
                      ? d === 'long'
                        ? 'var(--success-soft)'
                        : 'var(--danger-soft)'
                      : 'var(--surface-2)',
                  color:
                    direction === d
                      ? d === 'long'
                        ? 'var(--success)'
                        : 'var(--danger)'
                      : 'var(--muted)',
                  borderColor:
                    direction === d
                      ? d === 'long'
                        ? 'var(--success)'
                        : 'var(--danger)'
                      : 'var(--border)',
                }}
              >
                {d === 'long' ? '▲ Long' : '▼ Short'}
              </button>
            ))}
          </div>
        ))}

        {field('Entry price', (
          <input
            className="input tabnum"
            inputMode="decimal"
            placeholder={meta.decimals > 2 ? '0.00000' : '0.00'}
            value={entry}
            onChange={(ev) => setEntry(ev.target.value)}
          />
        ))}

        {field('Exit price', (
          <input
            className="input tabnum"
            inputMode="decimal"
            placeholder={meta.decimals > 2 ? '0.00000' : '0.00'}
            value={exit}
            onChange={(ev) => setExit(ev.target.value)}
          />
        ))}

        {field(`Position size (${meta.unitLong})`, (
          <input
            className="input tabnum"
            inputMode="decimal"
            placeholder="0.00"
            value={size}
            onChange={(ev) => setSize(ev.target.value)}
          />
        ))}

        {field('Risk amount ($)', (
          <input
            className="input tabnum"
            inputMode="decimal"
            placeholder="optional"
            value={riskAmount}
            onChange={(ev) => setRiskAmount(ev.target.value)}
          />
        ))}

        {field('Reward : Risk', (
          <input
            className="input tabnum"
            inputMode="decimal"
            placeholder="e.g. 2  (means 1:2)"
            value={rr}
            onChange={(ev) => setRr(ev.target.value)}
          />
        ))}

        {field('Tags', (
          <input
            className="input"
            placeholder="london-breakout, trend"
            value={tags}
            onChange={(ev) => setTags(ev.target.value)}
          />
        ))}

        {field('Strategy', (
          <input
            className="input"
            placeholder="e.g. London breakout"
            value={strategy}
            onChange={(ev) => setStrategy(ev.target.value)}
          />
        ))}

        <div className="sm:col-span-2">
          {field('Notes', (
            <textarea
              className="textarea"
              placeholder="What did you see? What was the plan?"
              value={notes}
              onChange={(ev) => setNotes(ev.target.value)}
            />
          ))}
        </div>

        <div className="sm:col-span-2">
          {field('Lesson learned', (
            <textarea
              className="textarea"
              style={{ minHeight: 60 }}
              placeholder="What would you do differently next time?"
              value={lesson}
              onChange={(ev) => setLesson(ev.target.value)}
            />
          ))}
        </div>
      </div>

      {livePnl !== null && (
        <div
          className="mt-5 flex items-center justify-between px-4 py-3 rounded-2xl"
          style={{
            background: livePnl >= 0 ? 'var(--success-soft)' : 'var(--danger-soft)',
            color: livePnl >= 0 ? 'var(--success)' : 'var(--danger)',
          }}
        >
          <span className="text-sm font-medium">Estimated P&L</span>
          <span className="text-lg font-bold tabnum">
            {livePnl >= 0 ? '+' : ''}
            {num(livePnl, 2)}
          </span>
        </div>
      )}

      {error && (
        <p className="mt-4 text-sm font-medium" style={{ color: 'var(--danger)' }}>
          {error}
        </p>
      )}
    </Modal>
  );
}

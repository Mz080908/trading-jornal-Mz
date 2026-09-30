import { useRef, useState } from 'react';
import type { Settings, Trade } from '../types';
import { downloadCsv, parseCsv } from '../lib/csv';
import { Card, SectionHeader, Segmented } from './ui';
import { IconDownload, IconMoon, IconSun, IconUpload } from './icons';

interface Props {
  trades: Trade[];
  settings: Settings;
  onSettings: (s: Settings) => void;
  onReplaceTrades: (t: Trade[]) => void;
  onClear: () => void;
}

export function SettingsView({ trades, settings, onSettings, onReplaceTrades, onClear }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ text: string; tone: 'ok' | 'bad' } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const { trades: parsed, skipped } = parseCsv(text);
      if (parsed.length === 0) {
        setMsg({ text: 'No valid trades found in that file.', tone: 'bad' });
        return;
      }
      const existingIds = new Set(trades.map((t) => t.id));
      const fresh = parsed.filter((t) => !existingIds.has(t.id));
      onReplaceTrades([...trades, ...fresh]);
      setMsg({
        text: `Imported ${fresh.length} trade${fresh.length === 1 ? '' : 's'}${skipped ? `, skipped ${skipped} row(s)` : ''}.`,
        tone: 'ok',
      });
    } catch {
      setMsg({ text: 'Could not read that file.', tone: 'bad' });
    }
  };

  const numField = (key: keyof Settings, label: string, hint: string, min: number, step = 1) => (
    <div>
      <label className="label">{label}</label>
      <input
        type="number"
        className="input tabnum"
        min={min}
        step={step}
        value={String(settings[key] ?? '')}
        onChange={(e) => onSettings({ ...settings, [key]: Number(e.target.value) })}
      />
      <p className="text-[0.72rem] text-faint mt-1.5">{hint}</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
      <Card>
        <SectionHeader title="Appearance" sub="Dark is on by default." />
        <div className="flex items-center gap-3 flex-wrap">
          <Segmented
            value={settings.theme}
            options={[
              { value: 'dark', label: '🌙 Dark' },
              { value: 'light', label: '☀️ Light' },
            ]}
            onChange={(v) => onSettings({ ...settings, theme: v })}
          />
          <span className="btn btn-ghost" aria-hidden>
            {settings.theme === 'dark' ? <IconMoon size={16} /> : <IconSun size={16} />}
          </span>
        </div>
      </Card>

      <Card>
        <SectionHeader title="Journal profile" sub="Used by the Smart Insights coach." />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Account size ($)</label>
            <input
              type="number"
              className="input tabnum"
              min={0}
              placeholder="e.g. 10000"
              value={settings.accountSize ?? ''}
              onChange={(e) =>
                onSettings({ ...settings, accountSize: e.target.value ? Number(e.target.value) : undefined })
              }
            />
            <p className="text-[0.72rem] text-faint mt-1.5">Enables the risk-per-trade analysis.</p>
          </div>
          {numField('maxRiskPct', 'Max risk / trade (%)', 'Warns when a trade goes over this.', 0, 0.5)}
          {numField('targetRR', 'Target R:R', 'Minimum reward:risk you aim for.', 0.5, 0.5)}
          {numField('maxTradesPerDay', 'Max trades / day', 'Baseline for the overtrading check.', 1)}
        </div>
      </Card>

      <Card>
        <SectionHeader title="Export & import" sub="Your data lives in this browser (localStorage)." />
        <div className="flex flex-col sm:flex-row gap-3">
          <button className="btn btn-soft flex-1" onClick={() => downloadCsv(trades)}>
            <IconDownload size={16} /> Export CSV
          </button>
          <button className="btn btn-soft flex-1" onClick={() => fileRef.current?.click()}>
            <IconUpload size={16} /> Import CSV
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              void onFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
        {msg && (
          <p className="text-sm mt-3 font-medium" style={{ color: msg.tone === 'ok' ? 'var(--success)' : 'var(--danger)' }}>
            {msg.text}
          </p>
        )}
        <p className="text-xs text-faint mt-3 leading-relaxed">
          {trades.length} trade{trades.length === 1 ? '' : 's'} stored locally. Nothing is uploaded —
          export regularly to keep a backup.
        </p>
      </Card>

      <Card>
        <SectionHeader title="Danger zone" sub="Irreversible actions." />
        {!confirmClear ? (
          <button className="btn btn-danger" onClick={() => setConfirmClear(true)}>
            Clear all trades
          </button>
        ) : (
          <div className="p-4 rounded-2xl" style={{ background: 'var(--danger-soft)' }}>
            <p className="text-sm font-medium mb-3" style={{ color: 'var(--danger)' }}>
              Delete every trade in this journal? This cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <button className="btn btn-ghost" onClick={() => setConfirmClear(false)}>
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={() => {
                  onClear();
                  setConfirmClear(false);
                }}
              >
                Delete all
              </button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

import type { Trade } from '../types';
import { composeTrade } from '../store';

const HEADER = [
  'id', 'datetime', 'pair', 'direction', 'entry', 'exit', 'size',
  'riskAmount', 'rr', 'pnl', 'tags', 'strategy', 'notes', 'lesson',
];

function cell(v: unknown): string {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function tradesToCsv(trades: Trade[]): string {
  const rows = trades.map((t) =>
    [
      t.id, t.datetime, t.pair, t.direction, t.entry, t.exit, t.size,
      t.riskAmount ?? '', t.rr ?? '', t.pnl, t.tags.join('|'),
      t.strategy ?? '', t.notes ?? '', t.lesson ?? '',
    ].map(cell).join(','),
  );
  return [HEADER.join(','), ...rows].join('\r\n');
}

export function downloadCsv(trades: Trade[]): void {
  const blob = new Blob([tradesToCsv(trades)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `trading-journal-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQ) {
      if (c === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') {
        inQ = false;
      } else {
        cur += c;
      }
    } else if (c === '"') {
      inQ = true;
    } else if (c === ',') {
      out.push(cur);
      cur = '';
    } else {
      cur += c;
    }
  }
  out.push(cur);
  return out;
}

/** Parses a CSV (ours or a compatible external file) into trades. Returns parsed + skipped row count. */
export function parseCsv(text: string): { trades: Trade[]; skipped: number } {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { trades: [], skipped: 0 };
  const header = splitCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = (name: string) => header.indexOf(name);
  const trades: Trade[] = [];
  let skipped = 0;
  for (let i = 1; i < lines.length; i++) {
    try {
      const cols = splitCsvLine(lines[i]);
      const get = (n: string) => (idx(n) >= 0 ? (cols[idx(n)] ?? '').trim() : '');
      const pair = get('pair').toUpperCase();
      if (!['EURUSD', 'GBPUSD', 'EURGBP', 'DJ30', 'BTC', 'ETH'].includes(pair)) {
        skipped++;
        continue;
      }
      const direction = get('direction').toLowerCase().startsWith('s') ? 'short' : 'long';
      const entry = Number(get('entry'));
      const exit = Number(get('exit'));
      const size = Number(get('size'));
      if (![entry, exit, size].every(Number.isFinite)) {
        skipped++;
        continue;
      }
      const datetime = get('datetime') || get('date') || new Date().toISOString().slice(0, 16);
      const riskAmount = get('riskamount') || get('risk') ? Number(get('riskamount') || get('risk')) : undefined;
      const rr = get('rr') ? Number(get('rr')) : undefined;
      const pnlRaw = get('pnl');
      trades.push(
        composeTrade(
          {
            datetime,
            pair: pair as Trade['pair'],
            direction: direction as Trade['direction'],
            entry,
            exit,
            size,
            riskAmount: riskAmount !== undefined && Number.isFinite(riskAmount) ? riskAmount : undefined,
            rr: rr !== undefined && Number.isFinite(rr) ? rr : undefined,
            tags: (get('tags') || get('strategy') || '').split(/[|;]/).map((s) => s.trim()).filter(Boolean),
            strategy: get('strategy') || undefined,
            notes: get('notes') || undefined,
            lesson: get('lesson') || undefined,
            manualPnl: pnlRaw !== '' && Number.isFinite(Number(pnlRaw)) ? Number(pnlRaw) : undefined,
          },
          get('id') || undefined,
        ),
      );
    } catch {
      skipped++;
    }
  }
  return { trades, skipped };
}

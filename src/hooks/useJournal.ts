import { useEffect, useMemo, useState } from 'react';
import type { Filters, Settings, Trade } from '../types';
import { defaultFilters, loadSettings, loadTrades, matchesFilters, saveSettings, saveTrades } from '../store';
import { periodBounds } from '../lib/format';

export function useJournal() {
  const [trades, setTrades] = useState<Trade[]>(() => loadTrades());
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [filters, setFilters] = useState<Filters>(() => defaultFilters());

  useEffect(() => saveTrades(trades), [trades]);
  useEffect(() => saveSettings(settings), [settings]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    document.documentElement.style.colorScheme = settings.theme;
  }, [settings.theme]);

  const bounds = useMemo(
    () => periodBounds(filters.period, filters.custom),
    [filters.period, filters.custom.from, filters.custom.to],
  );

  const filtered = useMemo(
    () => trades.filter((t) => matchesFilters(t, filters, bounds.from, bounds.to)),
    [trades, filters, bounds.from.getTime(), bounds.to.getTime()],
  );

  const allTime = useMemo(() => trades.length, [trades]);

  const addTrade = (t: Trade) => setTrades((prev) => [t, ...prev]);
  const updateTrade = (t: Trade) =>
    setTrades((prev) => prev.map((x) => (x.id === t.id ? t : x)));
  const deleteTrade = (id: string) => setTrades((prev) => prev.filter((x) => x.id !== id));
  const replaceTrades = (next: Trade[]) => setTrades(next);

  return {
    trades,
    allTime,
    filtered,
    filters,
    setFilters,
    settings,
    setSettings,
    addTrade,
    updateTrade,
    deleteTrade,
    replaceTrades,
  };
}

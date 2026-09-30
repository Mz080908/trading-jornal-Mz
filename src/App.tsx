import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Trade } from './types';
import { useJournal } from './hooks/useJournal';
import { registerServiceWorker, usePwa } from './lib/pwa';
import { periodBounds } from './lib/format';
import { Dashboard } from './components/Dashboard';
import { TradeList } from './components/TradeList';
import { TradeForm } from './components/TradeForm';
import { FilterPanel } from './components/FilterPanel';
import { Insights } from './components/Insights';
import { SettingsView } from './components/SettingsView';
import {
  IconDashboard,
  IconList,
  IconLogo,
  IconMenu,
  IconMoon,
  IconPlus,
  IconSettings,
  IconSpark,
  IconSun,
  IconClose,
} from './components/icons';

type View = 'dashboard' | 'trades' | 'insights' | 'settings';

const NAV: { key: View; label: string; icon: (p: { size?: number }) => React.ReactNode }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: (p) => <IconDashboard {...p} /> },
  { key: 'trades', label: 'Trades', icon: (p) => <IconList {...p} /> },
  { key: 'insights', label: 'Insights', icon: (p) => <IconSpark {...p} /> },
  { key: 'settings', label: 'Settings', icon: (p) => <IconSettings {...p} /> },
];

function periodLabel(period: string, custom: { from: string; to: string }): string {
  const { from, to } = periodBounds(period, custom);
  const fmt = (d: Date) =>
    `${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]}`;
  if (period === 'today') return 'Today';
  if (period === 'week') return 'This week';
  if (period === 'month') return 'This month';
  return `${fmt(from)} – ${fmt(to)}`;
}

export default function App() {
  const j = useJournal();
  const [view, setView] = useState<View>('dashboard');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Trade | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const pwa = usePwa();

  useEffect(() => registerServiceWorker(), []);

  // deep links: /?action=new and /?view=dashboard
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('action') === 'new') {
      setEditing(null);
      setFormOpen(true);
    }
    const v = q.get('view');
    if (v === 'dashboard' || v === 'trades' || v === 'insights' || v === 'settings') setView(v);
  }, []);

  // Ctrl/Cmd + N quick add
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setEditing(null);
        setFormOpen(true);
      }
      if (e.key === 'Escape') {
        setFormOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openEdit = (t: Trade) => {
    setEditing(t);
    setFormOpen(true);
  };

  const saveTrade = (t: Trade) => {
    if (editing) j.updateTrade(t);
    else j.addTrade(t);
    setEditing(null);
  };

  const title = useMemo(() => {
    switch (view) {
      case 'dashboard':
        return 'Dashboard';
      case 'trades':
        return 'Trades';
      case 'insights':
        return 'Smart Insights';
      case 'settings':
        return 'Settings';
    }
  }, [view]);

  const subtitle = useMemo(() => {
    if (view === 'trades') return `${j.filtered.length} of ${j.trades.length} trades`;
    if (view === 'dashboard' || view === 'insights')
      return periodLabel(j.filters.period, j.filters.custom);
    return 'Preferences, export & data';
  }, [view, j.filtered.length, j.trades.length, j.filters.period, j.filters.custom]);

  const toggleTheme = () =>
    j.setSettings({ ...j.settings, theme: j.settings.theme === 'dark' ? 'light' : 'dark' });

  const sidebar = (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-2 pt-1 pb-6">
        <IconLogo size={36} />
        <div>
          <div className="font-bold text-[1.02rem] tracking-tight leading-tight">Trade Journal</div>
          <div className="text-[0.7rem] text-faint font-medium">log · review · improve</div>
        </div>
      </div>

      <nav className="space-y-1.5 flex-1">
        {NAV.map((n) => (
          <button
            key={n.key}
            className="nav-item"
            data-active={view === n.key}
            onClick={() => {
              setView(n.key);
              setMenuOpen(false);
            }}
          >
            {n.icon({ size: 19 })}
            {n.label}
          </button>
        ))}
      </nav>

      <div className="space-y-3 pt-4">
        {pwa.canInstall && (
          <button className="btn btn-primary w-full" onClick={() => void pwa.promptInstall()}>
            Install app
          </button>
        )}
        <div className="card-flat p-3.5 text-[0.72rem] text-muted leading-relaxed">
          <span className="font-semibold text-ink">Tip:</span> press{' '}
          <span className="kbd">Ctrl</span> + <span className="kbd">N</span> anywhere to log a trade
          fast.
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-full" style={{ background: 'var(--bg)' }}>
      {/* ------------------------------ desktop ------------------------------ */}
      <div className="hidden lg:flex h-screen">
        <aside
          className="w-[264px] shrink-0 p-5 flex flex-col"
          style={{ borderRight: '1px solid var(--border)', background: 'var(--surface)' }}
        >
          {sidebar}
        </aside>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-[1200px] mx-auto px-6 xl:px-10 py-7 pb-16">
            <header className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                <p className="text-sm text-muted mt-1">{subtitle}</p>
              </div>
              <div className="flex items-center gap-2.5">
                <button className="btn btn-ghost btn-icon" onClick={toggleTheme} aria-label="Toggle theme">
                  {j.settings.theme === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <IconPlus size={17} /> Log trade
                </button>
              </div>
            </header>

            <AnimatePresence mode="wait">
              <motion.div
                key={view}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
              >
                {view === 'dashboard' && (
                  <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-5 items-start">
                    <Dashboard trades={j.filtered} />
                    <div className="space-y-5">
                      <FilterPanel
                        filters={j.filters}
                        onChange={j.setFilters}
                        trades={j.filtered}
                      />
                      <div className="card p-5">
                        <h3 className="section-title mb-3">Recent trades</h3>
                        <div className="space-y-2.5">
                          {[...j.trades]
                            .sort((a, b) => b.datetime.localeCompare(a.datetime))
                            .slice(0, 4)
                            .map((t) => (
                              <button
                                key={t.id}
                                className="w-full text-left card-flat px-3.5 py-2.5 flex items-center justify-between gap-3"
                                onClick={() => openEdit(t)}
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold">{t.pair}</div>
                                  <div className="text-[0.7rem] text-faint">
                                    {t.direction === 'long' ? 'Long' : 'Short'} · {t.datetime.slice(5, 10)}
                                  </div>
                                </div>
                                <span
                                  className="text-sm font-bold tabnum shrink-0"
                                  style={{
                                    color: t.pnl > 0 ? 'var(--success)' : t.pnl < 0 ? 'var(--danger)' : 'var(--muted)',
                                  }}
                                >
                                  {t.pnl > 0 ? '+' : ''}
                                  {Math.round(t.pnl)}
                                </span>
                              </button>
                            ))}
                          {j.trades.length === 0 && (
                            <p className="text-xs text-faint">No trades yet.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {view === 'trades' && (
                  <div className="space-y-4">
                    <FilterPanel
                      filters={j.filters}
                      onChange={j.setFilters}
                      trades={j.filtered}
                    />
                    <TradeList
                      trades={j.filtered}
                      onEdit={openEdit}
                      onDelete={(t) => j.deleteTrade(t.id)}
                      onAdd={() => {
                        setEditing(null);
                        setFormOpen(true);
                      }}
                    />
                  </div>
                )}

                {view === 'insights' && <Insights trades={j.filtered} settings={j.settings} />}
                {view === 'settings' && (
                  <SettingsView
                    trades={j.trades}
                    settings={j.settings}
                    onSettings={j.setSettings}
                    onReplaceTrades={j.replaceTrades}
                    onClear={() => j.replaceTrades([])}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* ------------------------------- mobile ------------------------------ */}
      <div className="lg:hidden flex flex-col min-h-screen">
        <header
          className="sticky top-0 z-40 px-4 pt-3 pb-2.5 flex items-center justify-between gap-3"
          style={{
            background: 'color-mix(in srgb, var(--bg) 82%, transparent)',
            backdropFilter: 'blur(14px)',
            WebkitBackdropFilter: 'blur(14px)',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              className="btn btn-ghost btn-icon lg:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
            >
              <IconMenu size={19} />
            </button>
            <IconLogo size={30} />
            <div className="min-w-0">
              <div className="font-bold text-[0.98rem] leading-tight truncate">{title}</div>
              <div className="text-[0.68rem] text-faint truncate">{subtitle}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button className="btn btn-ghost btn-icon" onClick={toggleTheme} aria-label="Toggle theme">
              {j.settings.theme === 'dark' ? <IconSun size={17} /> : <IconMoon size={17} />}
            </button>
            <button
              className="btn btn-primary"
              style={{ padding: '9px 13px' }}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <IconPlus size={16} /> <span className="hidden sm:inline">Log trade</span>
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pt-4 pb-28 max-w-[720px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {view === 'dashboard' && <Dashboard trades={j.filtered} />}
              {view === 'trades' && (
                <div className="space-y-4">
                  <FilterPanel
                    filters={j.filters}
                    onChange={j.setFilters}
                    trades={j.filtered}
                  />
                  <TradeList
                    trades={j.filtered}
                    onEdit={openEdit}
                    onDelete={(t) => j.deleteTrade(t.id)}
                    onAdd={() => {
                      setEditing(null);
                      setFormOpen(true);
                    }}
                  />
                </div>
              )}
              {view === 'insights' && <Insights trades={j.filtered} settings={j.settings} />}
              {view === 'settings' && (
                <SettingsView
                  trades={j.trades}
                  settings={j.settings}
                  onSettings={j.setSettings}
                  onReplaceTrades={j.replaceTrades}
                  onClear={() => j.replaceTrades([])}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* bottom nav */}
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 flex"
          style={{
            background: 'color-mix(in srgb, var(--surface) 88%, transparent)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderTop: '1px solid var(--border)',
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}
        >
          {NAV.map((n) => (
            <button
              key={n.key}
              className="tab-bottom"
              data-active={view === n.key}
              onClick={() => setView(n.key)}
            >
              {n.icon({ size: 21 })}
              {n.label}
            </button>
          ))}
        </nav>
      </div>

      {/* mobile menu drawer */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed top-0 bottom-0 left-0 z-50 w-[280px] p-5 flex flex-col lg:hidden"
              style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)' }}
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <IconLogo size={30} />
                  <span className="font-bold">Trade Journal</span>
                </div>
                <button className="btn btn-ghost btn-icon" onClick={() => setMenuOpen(false)} aria-label="Close menu">
                  <IconClose size={17} />
                </button>
              </div>
              {sidebar}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <TradeForm open={formOpen} onClose={() => { setFormOpen(false); setEditing(null); }} onSave={saveTrade} editing={editing} />
    </div>
  );
}

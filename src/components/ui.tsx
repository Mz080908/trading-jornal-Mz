import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/* ------------------------------- containers ------------------------------- */
export function Card({
  children,
  className = '',
  pad = true,
}: {
  children: ReactNode;
  className?: string;
  pad?: boolean;
}) {
  return <div className={`card ${pad ? 'p-5 sm:p-6' : ''} ${className}`}>{children}</div>;
}

export function SectionHeader({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 mb-4">
      <div className="min-w-0">
        <h3 className="section-title">{title}</h3>
        {sub && <p className="text-xs text-muted mt-0.5">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/* --------------------------------- badges --------------------------------- */
export function Badge({
  tone = 'be',
  children,
  className = '',
}: {
  tone?: 'win' | 'loss' | 'be' | 'accent';
  children: ReactNode;
  className?: string;
}) {
  const cls =
    tone === 'win'
      ? 'badge-win'
      : tone === 'loss'
        ? 'badge-loss'
        : tone === 'accent'
          ? ''
          : 'badge-be';
  const style = tone === 'accent' ? { background: 'var(--accent-soft)', color: 'var(--accent)' } : undefined;
  return (
    <span className={`badge ${cls} ${className}`} style={style}>
      {children}
    </span>
  );
}

/* --------------------------------- modal ---------------------------------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="dialog"
        style={wide ? { width: 'min(860px, calc(100vw - 32px))' } : undefined}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b shrink-0">
          <h2 className="section-title">{title}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="overflow-y-auto px-5 sm:px-6 py-5">{children}</div>
        {footer && (
          <div className="px-5 sm:px-6 py-4 border-t flex gap-3 justify-end shrink-0">{footer}</div>
        )}
      </div>
    </>
  );
}

/* --------------------------------- empty ---------------------------------- */
export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="flex flex-col items-center text-center py-12 px-6"
    >
      <div
        className="w-16 h-16 rounded-2xl grid place-items-center mb-4"
        style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
      >
        {icon}
      </div>
      <h3 className="text-base font-semibold mb-1.5">{title}</h3>
      <p className="text-sm text-muted max-w-sm leading-relaxed">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </motion.div>
  );
}

/* --------------------------------- skeleton -------------------------------- */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl ${className}`}
      style={{ background: 'var(--surface-3)' }}
    />
  );
}

/* ------------------------------ segmented control ------------------------- */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  full = false,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  full?: boolean;
}) {
  return (
    <div
      className={`inline-flex p-1 rounded-2xl gap-1 ${full ? 'w-full' : ''}`}
      style={{ background: 'var(--surface-3)', border: '1px solid var(--border)' }}
      role="tablist"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={`px-3.5 py-1.5 rounded-xl text-[0.82rem] font-semibold transition-all ${
              full ? 'flex-1' : ''
            }`}
            style={{
              background: active ? 'var(--surface)' : 'transparent',
              color: active ? 'var(--text)' : 'var(--muted)',
              boxShadow: active ? 'var(--shadow)' : 'none',
            }}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/* --------------------------------- tooltip -------------------------------- */
export function Delta({ value, suffix = '' }: { value: number; suffix?: string }) {
  const tone = value > 0 ? 'pos' : value < 0 ? 'neg' : 'neutral';
  return <span className={`tabnum ${tone}`}>{value > 0 ? '+' : ''}{value.toFixed(2)}{suffix}</span>;
}

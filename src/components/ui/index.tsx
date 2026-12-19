import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Info, RefreshCw } from 'lucide-react';
import { cx } from '../../lib/format';

export { Badge, type BadgeTone } from './Badge';
export { Dropdown, type DropdownOption } from './Dropdown';
export {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeaderCell,
  TableRow,
} from './Table';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-[4px] font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer whitespace-nowrap',
        size === 'sm' ? 'h-7 px-2.5 text-[12px]' : 'h-8 px-3 text-[12.5px]',
        variant === 'primary' &&
          'bg-[#7EA9E8] text-[#0D1117] hover:bg-[#92B7ED] border border-[#7EA9E8]',
        variant === 'secondary' &&
          'bg-[#202733] text-[#E6EDF5] border border-[#2B3441] hover:bg-[#262E3C] hover:border-[#394455]',
        variant === 'ghost' &&
          'bg-transparent text-[#9AA8B8] border border-transparent hover:bg-[#202733] hover:text-[#E6EDF5]',
        variant === 'danger' &&
          'bg-[#E16F78]/10 text-[#E16F78] border border-[#E16F78]/30 hover:bg-[#E16F78]/20',
        className,
      )}
      {...props}
    />
  );
}

export function Panel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cx(
        'bg-[#191F28] border border-[#2B3441] rounded-[6px]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function StatusDot({
  tone,
}: {
  tone: 'positive' | 'warning' | 'negative' | 'neutral' | 'accent';
}) {
  const color =
    tone === 'positive'
      ? 'bg-[#46C7A5]'
      : tone === 'warning'
        ? 'bg-[#E6A85C]'
        : tone === 'negative'
          ? 'bg-[#E16F78]'
          : tone === 'accent'
            ? 'bg-[#7EA9E8]'
            : 'bg-[#738093]';
  return <span className={cx('inline-block h-1.5 w-1.5 rounded-full shrink-0', color)} />;
}

export function StatusText({
  status,
}: {
  status: string;
}) {
  const tone: 'positive' | 'warning' | 'negative' | 'neutral' | 'accent' =
    status === 'Active' || status === 'Connected' || status === 'Succeeded' || status === 'Ready' || status === 'Completed'
      ? 'positive'
      : status === 'Learning' || status === 'Needs Attention' || status === 'Partial' || status === 'Completed with warnings' || status === 'Scheduled'
        ? 'warning'
        : status === 'Failed' || status === 'critical'
          ? 'negative'
          : 'neutral';

  const textColor =
    tone === 'positive'
      ? 'text-[#46C7A5]'
      : tone === 'warning'
        ? 'text-[#E6A85C]'
        : tone === 'negative'
          ? 'text-[#E16F78]'
          : 'text-[#9AA8B8]';

  return (
    <span className={cx('inline-flex items-center gap-1.5 text-[12px] font-medium', textColor)}>
      <StatusDot tone={tone} />
      {status}
    </span>
  );
}

export function SeverityBadge({
  severity,
}: {
  severity: 'critical' | 'warning' | 'positive' | 'info';
}) {
  const styles =
    severity === 'critical'
      ? 'text-[#E16F78] bg-[#E16F78]/10 border-[#E16F78]/25'
      : severity === 'warning'
        ? 'text-[#E6A85C] bg-[#E6A85C]/10 border-[#E6A85C]/25'
        : severity === 'positive'
          ? 'text-[#46C7A5] bg-[#46C7A5]/10 border-[#46C7A5]/25'
          : 'text-[#7EA9E8] bg-[#7EA9E8]/10 border-[#7EA9E8]/25';

  const label =
    severity === 'critical'
      ? 'Critical'
      : severity === 'warning'
        ? 'Warning'
        : severity === 'positive'
          ? 'Opportunity'
          : 'Observation';

  return (
    <span
      className={cx(
        'inline-flex items-center h-5 px-1.5 rounded-[3px] border text-[11px] font-medium tracking-[0.01em]',
        styles,
      )}
    >
      {label}
    </span>
  );
}

export function InfoTooltip({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={text}
        className="text-[#738093] hover:text-[#9AA8B8] transition-colors cursor-help"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-50 w-52 rounded-[4px] border border-[#394455] bg-[#202733] px-2.5 py-1.5 text-[11.5px] leading-snug text-[#E6EDF5] pointer-events-none"
        >
          {text}
        </span>
      )}
    </span>
  );
}

export function EmptyState({
  icon: Icon = Info,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="h-9 w-9 rounded-[6px] border border-[#2B3441] bg-[#202733] flex items-center justify-center mb-3">
        <Icon className="h-4 w-4 text-[#738093]" />
      </div>
      <p className="text-[13.5px] font-medium text-[#E6EDF5]">{title}</p>
      <p className="text-[12.5px] text-[#738093] mt-1 max-w-sm">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[6px] border border-[#E16F78]/30 bg-[#E16F78]/8 px-4 py-3">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 text-[#E16F78] mt-0.5 shrink-0" />
        <div>
          <p className="text-[13px] font-medium text-[#E6EDF5]">Unable to load data</p>
          <p className="text-[12px] text-[#9AA8B8] mt-0.5">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </Button>
      )}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-[4px] border border-[#46C7A5]/30 bg-[#46C7A5]/10 px-3 py-2 text-[12.5px] text-[#46C7A5]">
      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pb-4 border-b border-[#2B3441]">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#738093] mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-[#E6EDF5] leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-[12.5px] text-[#9AA8B8] mt-1">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        'h-8 rounded-[4px] border border-[#2B3441] bg-[#101319] px-2.5 text-[12.5px] text-[#E6EDF5] placeholder:text-[#738093] focus:border-[#7EA9E8] focus:outline-none transition-colors',
        className,
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        'h-8 rounded-[4px] border border-[#2B3441] bg-[#202733] px-2.5 text-[12.5px] text-[#E6EDF5] focus:border-[#7EA9E8] focus:outline-none transition-colors cursor-pointer',
        className,
      )}
      {...props}
    />
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex items-center h-8 rounded-[4px] border border-[#2B3441] bg-[#101319] p-0.5 gap-0.5"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cx(
              'h-full px-2.5 rounded-[3px] text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap',
              active
                ? 'bg-[#202733] text-[#E6EDF5] border border-[#394455]/70'
                : 'text-[#9AA8B8] border border-transparent hover:text-[#E6EDF5]',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

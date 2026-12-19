import React from 'react';
import { cx } from '../../lib/format';

/**
 * Shared analytical table primitives enforcing consistent row heights,
 * right-aligned tabular numeric columns, and hairline dividers.
 */

export function TableContainer({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={cx('overflow-x-auto', className)}>{children}</div>;
}

export function Table({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <table className={cx('w-full border-collapse text-left', className)}>{children}</table>;
}

export function TableHead({ children }: { children: React.ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-[#2B3441] bg-[#161B23]">{children}</tr>
    </thead>
  );
}

export function TableHeaderCell({
  align = 'left',
  className,
  children,
}: {
  align?: 'left' | 'right';
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <th
      scope="col"
      className={cx(
        'h-9 px-3.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#738093] whitespace-nowrap select-none',
        align === 'right' && 'text-right',
        className,
      )}
    >
      {children}
    </th>
  );
}

export function TableBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-[#2B3441]/70">{children}</tbody>;
}

export function TableRow({
  interactive = false,
  className,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement> & { interactive?: boolean }) {
  return (
    <tr
      className={cx(
        'h-10 transition-colors',
        interactive ? 'hover:bg-[#202733]/75 cursor-pointer' : 'hover:bg-[#202733]/40',
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({
  align = 'left',
  numeric = false,
  className,
  children,
}: {
  align?: 'left' | 'right';
  numeric?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <td
      className={cx(
        'px-3.5 text-[12.5px] whitespace-nowrap',
        align === 'right' && 'text-right',
        numeric && 'font-num',
        className,
      )}
    >
      {children}
    </td>
  );
}

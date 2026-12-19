import React from 'react';
import { cx } from '../../lib/format';

export type BadgeTone = 'neutral' | 'accent' | 'positive' | 'warning' | 'negative';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'text-[#9AA8B8] bg-[#202733] border-[#2B3441]',
  accent: 'text-[#7EA9E8] bg-[#7EA9E8]/10 border-[#7EA9E8]/25',
  positive: 'text-[#46C7A5] bg-[#46C7A5]/10 border-[#46C7A5]/25',
  warning: 'text-[#E6A85C] bg-[#E6A85C]/10 border-[#E6A85C]/25',
  negative: 'text-[#E16F78] bg-[#E16F78]/10 border-[#E16F78]/25',
};

/**
 * Restrained semantic badge primitive.
 * Reserve colored variants exclusively for states that carry meaning.
 */
export function Badge({
  tone = 'neutral',
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cx(
        'inline-flex items-center h-5 px-1.5 rounded-[3px] border text-[11px] font-medium tracking-[0.01em] whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

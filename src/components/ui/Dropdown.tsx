import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cx } from '../../lib/format';

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
}

/**
 * Restrained, keyboard-accessible custom dropdown control.
 * Avoids native OS chrome drift in dark analytical interfaces.
 */
export function Dropdown<T extends string = string>({
  value,
  options,
  onChange,
  icon: Icon,
  ariaLabel,
  align = 'left',
  className,
}: {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  icon?: React.ComponentType<{ className?: string }>;
  ariaLabel: string;
  align?: 'left' | 'right';
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div ref={containerRef} className={cx('relative inline-block', className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cx(
          'inline-flex h-8 w-full items-center justify-between gap-2 rounded-[4px] border border-[#2B3441] bg-[#191F28] px-2.5 text-[12px] font-medium text-[#E6EDF5] hover:border-[#394455] hover:bg-[#202733] transition-colors cursor-pointer whitespace-nowrap',
          open && 'border-[#7EA9E8]',
        )}
      >
        <span className="flex items-center gap-1.5 min-w-0">
          {Icon && <Icon className="h-3.5 w-3.5 text-[#738093] shrink-0" />}
          <span className="truncate">{selected?.label ?? value}</span>
        </span>
        <ChevronDown
          className={cx(
            'h-3.5 w-3.5 text-[#738093] shrink-0 transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className={cx(
            'absolute top-full mt-1.5 z-50 min-w-[180px] rounded-[6px] border border-[#394455] bg-[#191F28] p-1 shadow-lg',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cx(
                  'flex w-full items-start justify-between gap-3 rounded-[4px] px-2.5 py-1.5 text-left transition-colors cursor-pointer',
                  isSelected
                    ? 'bg-[#202733] text-[#E6EDF5]'
                    : 'text-[#9AA8B8] hover:bg-[#202733]/70 hover:text-[#E6EDF5]',
                )}
              >
                <span className="min-w-0">
                  <span className="block text-[12px] font-medium truncate">
                    {opt.label}
                  </span>
                  {opt.description && (
                    <span className="block text-[11px] text-[#738093] truncate">
                      {opt.description}
                    </span>
                  )}
                </span>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 text-[#7EA9E8] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

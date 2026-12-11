import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface DisclosureSectionProps {
  title: string;
  subtitle?: string;
  badge?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  toggleLabel?: { closed: string; open: string };
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}

export const DisclosureSection: React.FC<DisclosureSectionProps> = ({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  toggleLabel,
  actions,
  children,
  className = '',
  contentClassName = 'p-4 sm:p-5',
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const handleToggle = () => {
    const next = !open;
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  };

  return (
    <section
      className={`ww-card overflow-hidden transition-colors ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#F8FAFB] dark:bg-slate-800/50 hover:bg-slate-100/70 dark:hover:bg-slate-800/80 transition-colors">
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#E4E9ED] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#17263D] dark:text-slate-200">
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="ww-card-heading">{title}</span>
              {badge && (
                <span className="rounded bg-slate-200/70 dark:bg-slate-700/80 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          {toggleLabel && (
            <span className="hidden sm:inline-block shrink-0 text-xs font-medium text-[#087F78] dark:text-teal-400">
              {open ? toggleLabel.open : toggleLabel.closed}
            </span>
          )}
        </button>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>

      {open && (
        <div className={`border-t border-[#E4E9ED] dark:border-slate-800 ${contentClassName}`}>
          {children}
        </div>
      )}
    </section>
  );
};

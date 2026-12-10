import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface DisclosureSectionProps {
  title: string;
  subtitle?: string;
  badge?: string;
  defaultOpen?: boolean;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export const DisclosureSection: React.FC<DisclosureSectionProps> = ({
  title,
  subtitle,
  badge,
  defaultOpen = false,
  actions,
  children,
  className = '',
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      className={`ww-card overflow-hidden border-[#E4E9ED] bg-white ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#F8FAFB] hover:bg-slate-50/90 transition-colors">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded border border-[#E4E9ED] bg-white text-[#17263D]">
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="ww-card-heading">{title}</span>
              {badge && (
                <span className="rounded border border-[#E4E9ED] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                  {badge}
                </span>
              )}
            </div>
            {subtitle && <p className="text-[11px] text-slate-500">{subtitle}</p>}
          </div>
        </button>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>

      {open && <div className="border-t border-[#E4E9ED] p-4 sm:p-5">{children}</div>}
    </section>
  );
};

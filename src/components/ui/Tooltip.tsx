import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  content: string;
  side?: 'right' | 'bottom' | 'top';
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  side = 'bottom',
  children,
}) => {
  const [visible, setVisible] = useState(false);

  const posClass =
    side === 'right'
      ? 'left-full top-1/2 -translate-y-1/2 ml-2'
      : side === 'top'
        ? 'bottom-full left-1/2 -translate-x-1/2 mb-1.5'
        : 'top-full left-1/2 -translate-x-1/2 mt-1.5';

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={(e) => {
        const target = e.target as HTMLElement | null;
        if (target?.matches?.(':focus-visible')) {
          setVisible(true);
        }
      }}
      onBlur={() => setVisible(false)}
      onClick={() => setVisible(false)}
    >
      {children}
      {visible && (
        <span
          role="tooltip"
          className={`pointer-events-none absolute z-50 w-max max-w-xs rounded-md border border-slate-700 bg-[#17263D] px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg ${posClass}`}
        >
          {content}
        </span>
      )}
    </span>
  );
};

export const HelpTip: React.FC<{ text: string; side?: 'right' | 'bottom' | 'top' }> = ({
  text,
  side = 'bottom',
}) => (
  <Tooltip content={text} side={side}>
    <button
      type="button"
      aria-label={text}
      className="inline-flex items-center justify-center rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
    >
      <HelpCircle className="h-3.5 w-3.5" />
    </button>
  </Tooltip>
);

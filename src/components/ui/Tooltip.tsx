import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle } from 'lucide-react';

interface TooltipProps {
  content: string;
  side?: 'right' | 'bottom' | 'top';
  fullWidth?: boolean;
  children: React.ReactNode;
}

export const Tooltip: React.FC<TooltipProps> = ({
  content,
  side = 'bottom',
  fullWidth = false,
  children,
}) => {
  const [visible, setVisible] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(null);
  const triggerRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!visible || !triggerRef.current) {
      setCoords(null);
      return;
    }
    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (side === 'right') {
        setCoords({ top: rect.top + rect.height / 2, left: rect.right + 10 });
      } else if (side === 'top') {
        setCoords({ top: rect.top - 8, left: rect.left + rect.width / 2 });
      } else {
        setCoords({ top: rect.bottom + 8, left: rect.left + rect.width / 2 });
      }
    };
    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [visible, side]);

  const transformClass =
    side === 'right'
      ? '-translate-y-1/2'
      : side === 'top'
        ? '-translate-x-1/2 -translate-y-full'
        : '-translate-x-1/2';

  return (
    <span
      ref={triggerRef}
      className={`relative ${fullWidth ? 'flex w-full items-center justify-center' : 'inline-flex items-center'}`}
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
      {visible &&
        coords &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            role="tooltip"
            style={{ top: coords.top, left: coords.left }}
            className={`pointer-events-none fixed z-[90] w-max max-w-xs rounded-lg border border-slate-700/80 bg-[#101C2C] px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg ${transformClass}`}
          >
            {content}
          </span>,
          document.body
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

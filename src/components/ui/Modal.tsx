import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  title,
  subtitle,
  onClose,
  maxWidthClass = 'max-w-3xl',
  headerRight,
  children,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop-enter fixed inset-0 z-[55] flex items-center justify-center overflow-y-auto bg-slate-950/60 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className={`modal-panel-enter my-6 w-full ${maxWidthClass} rounded-xl border border-[#E4E9ED] bg-white shadow-xl`}>
        <div className="modal-header-navy flex items-center justify-between gap-3 rounded-t-xl border-b border-slate-700 bg-[#17263D] px-5 py-3.5 text-white">
          <div>
            <h2 className="text-sm font-semibold">{title}</h2>
            {subtitle && <p className="text-xs text-slate-300">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 no-print">
            {headerRight}
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div>{children}</div>
      </div>
    </div>
  );
};

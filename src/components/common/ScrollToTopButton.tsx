import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { Tooltip } from '../ui/Tooltip';

export const ScrollToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 320);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const handleClick = () => {
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="fixed bottom-5 right-5 z-30 no-print">
      <Tooltip content="Scroll back to top" side="top">
        <button
          type="button"
          onClick={handleClick}
          aria-label="Scroll to top"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white/95 text-slate-700 shadow-lg backdrop-blur hover:border-teal-500 hover:text-teal-700 dark:border-slate-700 dark:bg-[#131c2e]/95 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </Tooltip>
    </div>
  );
};

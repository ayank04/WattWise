import React from 'react';

interface FloatingToolbarProps {
  children: React.ReactNode;
  className?: string;
}

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  children,
  className = '',
}) => (
  <div
    className={`ww-glass inline-flex flex-wrap items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs ${className}`}
  >
    {children}
  </div>
);

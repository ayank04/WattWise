import React from 'react';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  subtle?: boolean;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  children,
  className = '',
  subtle = false,
}) => (
  <div
    className={`rounded-2xl border border-[var(--ww-glass-border)] ${
      subtle
        ? 'bg-[var(--ww-glass-subtle)] backdrop-blur-md shadow-sm'
        : 'bg-[var(--ww-glass)] backdrop-blur-lg shadow-[var(--ww-shadow-float)]'
    } ${className}`}
  >
    {children}
  </div>
);

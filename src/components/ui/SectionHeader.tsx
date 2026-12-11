import React from 'react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  actions,
  className = '',
}) => (
  <div className={`flex flex-wrap items-end justify-between gap-2 ${className}`}>
    <div>
      <h2 className="ww-section-heading">{title}</h2>
      {subtitle && (
        <p className="mt-0.5 text-xs text-[var(--ww-text-muted)]">{subtitle}</p>
      )}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

import React from 'react';
import type { DataStatus } from '../../types/domain';
import { DataStatusBadge } from './StatusBadge';

interface KpiCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  status?: DataStatus;
  accent?: 'default' | 'teal' | 'orange' | 'red';
  size?: 'hero' | 'compact';
  icon?: React.ReactNode;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  subtext,
  status,
  accent = 'default',
  size = 'hero',
  icon,
}) => {
  const dotCls =
    accent === 'teal'
      ? 'bg-[#0D9488]'
      : accent === 'orange'
        ? 'bg-amber-500'
        : accent === 'red'
          ? 'bg-red-500'
          : 'bg-slate-400';

  return (
    <div
      className={`ww-bento ww-card-interactive flex flex-col justify-between ${
        size === 'compact' ? 'p-4' : 'p-5'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`h-2 w-2 shrink-0 rounded-full ${dotCls}`} aria-hidden="true" />
          <span className="ww-label truncate">{label}</span>
        </div>
        {icon && (
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--ww-surface-elevated)] text-[#0D9488] dark:text-teal-400">
            {icon}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-baseline justify-between gap-2">
        <span
          key={String(value)}
          className={`kpi-value-enter ww-kpi-value ${
            size === 'compact' ? 'text-[22px] leading-tight' : 'text-2xl leading-tight'
          }`}
        >
          {value}
        </span>
        {status && <DataStatusBadge status={status} />}
      </div>

      {subtext && (
        <p className="mt-2 text-xs text-[var(--ww-text-muted)] leading-snug">{subtext}</p>
      )}
    </div>
  );
};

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
  const accentBorder =
    accent === 'teal'
      ? 'border-l-[3px] border-l-[#087F78]'
      : accent === 'orange'
        ? 'border-l-[3px] border-l-amber-600'
        : accent === 'red'
          ? 'border-l-[3px] border-l-[#C23B3B]'
          : '';

  return (
    <div
      className={`ww-card ww-card-interactive border-[#E4E9ED] bg-white ${
        size === 'compact' ? 'p-3.5' : 'p-4'
      } ${accentBorder}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="ww-label">
          {label}
        </span>
        {icon && <span className="text-slate-400">{icon}</span>}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span
          key={String(value)}
          className={`kpi-value-enter ww-kpi-value ${
            size === 'compact' ? 'text-xl' : 'text-[22px] leading-tight'
          }`}
        >
          {value}
        </span>
        {status && <DataStatusBadge status={status} />}
      </div>
      {subtext && <p className="mt-1.5 text-xs text-slate-600 leading-snug">{subtext}</p>}
    </div>
  );
};

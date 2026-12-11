import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { DataStatus } from '../../types/domain';
import { DataStatusBadge } from '../common/StatusBadge';
import { AnimatedCounter } from './AnimatedCounter';

interface TrendIndicatorProps {
  direction: 'up' | 'down' | 'flat';
  label: string;
  tone?: 'positive' | 'warning' | 'critical' | 'neutral';
}

export const TrendIndicator: React.FC<TrendIndicatorProps> = ({
  direction,
  label,
  tone = 'neutral',
}) => {
  const toneCls =
    tone === 'positive'
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
      : tone === 'warning'
        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
        : tone === 'critical'
          ? 'bg-red-500/10 text-red-700 dark:text-red-300 border-red-500/25'
          : 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20';

  const Icon =
    direction === 'up' ? ArrowUpRight : direction === 'down' ? ArrowDownRight : Minus;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${toneCls}`}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {label}
    </span>
  );
};

interface MetricCardProps {
  label: string;
  numericValue?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  value?: string | number;
  subtext?: string;
  status?: DataStatus;
  trend?: { direction: 'up' | 'down' | 'flat'; label: string; tone?: 'positive' | 'warning' | 'critical' | 'neutral' };
  accent?: 'default' | 'teal' | 'emerald' | 'orange' | 'red';
  icon?: React.ReactNode;
  sparkline?: number[];
  className?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  numericValue,
  decimals = 0,
  prefix = '',
  suffix = '',
  value,
  subtext,
  status,
  trend,
  accent = 'default',
  icon,
  sparkline,
  className = '',
}) => {
  const dotCls =
    accent === 'teal'
      ? 'bg-[#0D9488]'
      : accent === 'emerald'
        ? 'bg-[#10B981]'
        : accent === 'orange'
          ? 'bg-amber-500'
          : accent === 'red'
            ? 'bg-red-500'
            : 'bg-slate-400';

  return (
    <div
      className={`ww-bento ww-card-interactive relative flex flex-col justify-between p-4 sm:p-5 ${className}`}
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

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="ww-kpi-value text-2xl leading-none text-[var(--ww-text-primary)]">
          {typeof numericValue === 'number' ? (
            <AnimatedCounter
              value={numericValue}
              decimals={decimals}
              prefix={prefix}
              suffix={suffix}
            />
          ) : (
            <span>{value}</span>
          )}
        </div>
        {sparkline && sparkline.length >= 2 && (
          <MiniSparkline points={sparkline} />
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        {subtext ? (
          <p className="text-xs text-[var(--ww-text-muted)] leading-snug">{subtext}</p>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-1.5">
          {trend && (
            <TrendIndicator
              direction={trend.direction}
              label={trend.label}
              tone={trend.tone}
            />
          )}
          {status && <DataStatusBadge status={status} />}
        </div>
      </div>
    </div>
  );
};

function MiniSparkline({ points }: { points: number[] }) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = Math.max(0.1, max - min);
  const coords = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * 68;
      const y = 20 - ((v - min) / span) * 16;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg width="68" height="24" viewBox="0 0 68 24" aria-hidden="true" className="shrink-0">
      <polyline
        points={coords}
        fill="none"
        stroke="var(--ww-accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

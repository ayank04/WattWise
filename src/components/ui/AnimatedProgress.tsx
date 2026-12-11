import React from 'react';

interface AnimatedProgressProps {
  value: number;
  max?: number;
  tone?: 'teal' | 'emerald' | 'amber' | 'red';
  heightClass?: string;
  label?: string;
}

export const AnimatedProgress: React.FC<AnimatedProgressProps> = ({
  value,
  max = 100,
  tone = 'teal',
  heightClass = 'h-2',
  label,
}) => {
  const pct = Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0));
  const barCls =
    tone === 'emerald'
      ? 'bg-[#10B981]'
      : tone === 'amber'
        ? 'bg-amber-500'
        : tone === 'red'
          ? 'bg-red-500'
          : 'bg-[#0D9488]';

  return (
    <div className="w-full" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className={`w-full overflow-hidden rounded-full bg-[var(--ww-surface-elevated)] ${heightClass}`}>
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${barCls}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

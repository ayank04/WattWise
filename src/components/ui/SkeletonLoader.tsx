import React from 'react';

interface SkeletonLoaderProps {
  variant?: 'card' | 'chart' | 'rows';
  rows?: number;
  className?: string;
}

export const SkeletonLoader: React.FC<SkeletonLoaderProps> = ({
  variant = 'card',
  rows = 3,
  className = '',
}) => {
  if (variant === 'chart') {
    return (
      <div className={`ww-bento p-5 animate-pulse space-y-4 ${className}`} aria-busy="true">
        <div className="flex items-center justify-between">
          <div className="h-4 w-48 rounded-md bg-[var(--ww-surface-elevated)]" />
          <div className="h-6 w-24 rounded-md bg-[var(--ww-surface-elevated)]" />
        </div>
        <div className="h-56 w-full rounded-xl bg-[var(--ww-surface-elevated)]" />
      </div>
    );
  }

  if (variant === 'rows') {
    return (
      <div className={`ww-bento p-5 animate-pulse space-y-3 ${className}`} aria-busy="true">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-10 w-full rounded-lg bg-[var(--ww-surface-elevated)]" />
        ))}
      </div>
    );
  }

  return (
    <div className={`ww-bento p-5 animate-pulse space-y-3 ${className}`} aria-busy="true">
      <div className="h-3 w-28 rounded bg-[var(--ww-surface-elevated)]" />
      <div className="h-7 w-36 rounded-md bg-[var(--ww-surface-elevated)]" />
      <div className="h-3 w-44 rounded bg-[var(--ww-surface-elevated)]" />
    </div>
  );
};

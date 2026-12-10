import React from 'react';

export const SkeletonCard: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`rounded-lg border border-slate-200 bg-white p-4 shadow-2xs ${className}`}
  >
    <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
    <div className="mt-3 h-7 w-32 animate-pulse rounded bg-slate-200" />
    <div className="mt-2.5 h-3 w-40 animate-pulse rounded bg-slate-100" />
  </div>
);

export const LoadingIndicator: React.FC<{
  label?: string;
  compact?: boolean;
}> = ({ label = 'Loading WattWise telemetry…', compact = false }) => {
  if (compact) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-5"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-teal-600" />
          <span>{label}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-600 shadow-2xs">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-teal-600" />
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
    </div>
  );
};

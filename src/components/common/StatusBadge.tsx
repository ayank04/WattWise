import React from 'react';
import type { DataStatus } from '../../types/domain';

const DATA_STATUS_STYLES: Record<DataStatus, string> = {
  PROPOSED: 'bg-[#F5F7F8] text-slate-700 border-[#E4E9ED]',
  SIMULATED: 'bg-sky-50/80 text-sky-800 border-sky-200/80',
  'LIVE-METERED': 'bg-emerald-50/80 text-[#087F78] border-emerald-200/80',
  DERIVED: 'bg-indigo-50/80 text-indigo-800 border-indigo-200/80',
  ESTIMATED: 'bg-amber-50/80 text-amber-800 border-amber-200/80',
  VERIFIED: 'bg-[#087F78]/10 text-[#087F78] border-[#087F78]/30',
};

export const DataStatusBadge: React.FC<{
  status: DataStatus;
  labelSuffix?: string;
  size?: 'xs' | 'sm';
}> = ({ status, labelSuffix, size = 'xs' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border font-mono font-medium uppercase tracking-wide ${
        size === 'xs' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs'
      } ${DATA_STATUS_STYLES[status]}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'VERIFIED' || status === 'LIVE-METERED'
            ? 'bg-teal-600'
            : status === 'ESTIMATED'
              ? 'bg-amber-500'
              : status === 'SIMULATED'
                ? 'bg-sky-600'
                : 'bg-slate-500'
        }`}
      />
      {status}
      {labelSuffix ? ` · ${labelSuffix}` : ''}
    </span>
  );
};

export const SeverityBadge: React.FC<{ severity: string }> = ({ severity }) => {
  const cls =
    severity === 'Critical'
      ? 'bg-red-50/90 text-[#C23B3B] border-red-200/90'
      : severity === 'High'
        ? 'bg-orange-50/90 text-orange-700 border-orange-200/90'
        : severity === 'Medium'
          ? 'bg-amber-50/90 text-amber-700 border-amber-200/90'
          : 'bg-[#F5F7F8] text-slate-700 border-[#E4E9ED]';
  const symbol =
    severity === 'Critical'
      ? '▲'
      : severity === 'High'
        ? '◆'
        : severity === 'Medium'
          ? '●'
          : '○';
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-xs font-medium ${cls}`}>
      <span aria-hidden="true" className="text-[9px] leading-none">
        {symbol}
      </span>
      {severity}
    </span>
  );
};

export const HealthBadge: React.FC<{ status: string }> = ({ status }) => {
  const cls =
    status === 'Online' || status === 'Healthy'
      ? 'bg-[#159B77]/10 text-[#087F78] border-[#159B77]/30'
      : status === 'Offline' || status === 'Critical'
        ? 'bg-red-50/90 text-[#C23B3B] border-red-200/90'
        : 'bg-amber-50/90 text-amber-800 border-amber-200/90';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium ${cls}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'Online' || status === 'Healthy'
            ? 'bg-[#159B77]'
            : status === 'Offline' || status === 'Critical'
              ? 'bg-[#C23B3B]'
              : 'bg-amber-500'
        }`}
      />
      {status}
    </span>
  );
};

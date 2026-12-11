import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { DataStatus } from '../../types/domain';
import { DataStatusBadge } from './StatusBadge';
import { HelpTip } from '../ui/Tooltip';

interface PageHeaderProps {
  title: string;
  description: string;
  breadcrumb?: string[];
  helpText?: string;
  status?: DataStatus;
  statusSuffix?: string;
  actions?: React.ReactNode;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  description,
  breadcrumb,
  helpText,
  status = 'SIMULATED',
  statusSuffix = 'Demo Campus',
  actions,
}) => {
  const crumbs = breadcrumb ?? ['WattWise Demo Campus', title];

  return (
    <div className="mb-5 flex flex-col gap-3 border-b border-[#E4E9ED] pb-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <nav
          aria-label="Page Breadcrumb"
          className="mb-1 flex items-center gap-1 text-[11px] text-slate-500"
        >
          {crumbs.map((c, idx) => (
            <React.Fragment key={`${c}-${idx}`}>
              {idx > 0 && <ChevronRight className="h-3 w-3 text-slate-400" />}
              <span className={idx === crumbs.length - 1 ? 'font-medium text-[#17263D] dark:text-slate-200' : ''}>
                {c}
              </span>
            </React.Fragment>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="ww-page-title">{title}</h1>
          {helpText && <HelpTip text={helpText} side="bottom" />}
          <DataStatusBadge status={status} labelSuffix={statusSuffix} size="xs" />
        </div>
        <p className="mt-1 text-xs sm:text-[13px] text-slate-600 leading-relaxed">{description}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 no-print">{actions}</div>}
    </div>
  );
};

import React from 'react';

export const DataTableContainer: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = '' }) => (
  <div
    className={`ww-card overflow-x-auto border-[#E4E9ED] bg-white ${className}`}
  >
    {children}
  </div>
);

export const TableHeadRow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <tr className="border-b border-[#E4E9ED] bg-[#F5F7F8] text-[11px] font-semibold uppercase tracking-wide text-slate-500">
    {children}
  </tr>
);

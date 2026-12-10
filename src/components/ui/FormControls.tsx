import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input: React.FC<InputProps> = ({ label, className = '', id, ...rest }) => {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`w-full rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs text-[#17263D] placeholder:text-slate-400 focus:border-[#087F78] disabled:bg-[#F5F7F8] disabled:text-slate-500 ${className}`}
        {...rest}
      />
    </div>
  );
};

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

export const Select: React.FC<SelectProps> = ({
  label,
  className = '',
  id,
  children,
  ...rest
}) => {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`rounded-md border border-[#E4E9ED] bg-white px-2.5 py-1.5 text-xs font-medium text-[#17263D] shadow-2xs focus:border-[#087F78] disabled:bg-[#F5F7F8] ${className}`}
        {...rest}
      >
        {children}
      </select>
    </div>
  );
};

export const FilterBar: React.FC<{
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
  className?: string;
}> = ({ children, rightSlot, className = '' }) => {
  return (
    <div
      className={`ww-card mb-5 flex flex-wrap items-center justify-between gap-3 border-[#E4E9ED] bg-white p-3 ${className}`}
    >
      <div className="flex flex-wrap items-center gap-2.5">{children}</div>
      {rightSlot && <div className="flex items-center gap-2 text-xs text-slate-500">{rightSlot}</div>}
    </div>
  );
};

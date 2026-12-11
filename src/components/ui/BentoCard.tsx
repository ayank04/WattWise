import React from 'react';

interface BentoGridProps {
  children: React.ReactNode;
  className?: string;
}

export const BentoGrid: React.FC<BentoGridProps> = ({ children, className = '' }) => (
  <div className={`grid grid-cols-1 gap-4 lg:grid-cols-12 ${className}`}>{children}</div>
);

interface BentoCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  glass?: boolean;
  padding?: 'sm' | 'md' | 'lg' | 'none';
}

export const BentoCard: React.FC<BentoCardProps> = ({
  children,
  className = '',
  interactive = false,
  glass = false,
  padding = 'md',
}) => {
  const padCls =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6'
          : 'p-5';

  return (
    <section
      className={`${glass ? 'ww-glass rounded-2xl' : 'ww-bento'} ${
        interactive ? 'ww-card-interactive' : ''
      } ${padCls} ${className}`}
    >
      {children}
    </section>
  );
};

import React, { useCallback, useRef } from 'react';
import type * as echarts from 'echarts';
import { Download, RotateCcw } from 'lucide-react';
import type { DataStatus } from '../../types/domain';
import { DataStatusBadge } from '../common/StatusBadge';
import { useTheme } from '../../store/ThemeContext';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  unit: string;
  dateRangeLabel: string;
  status?: DataStatus;
  exportFileName?: string;
  showResetZoom?: boolean;
  controlsSlot?: React.ReactNode;
  children: (bindChart: (instance: echarts.ECharts) => void) => React.ReactNode;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  unit,
  dateRangeLabel,
  status = 'SIMULATED',
  exportFileName = 'wattwise_chart',
  showResetZoom = false,
  controlsSlot,
  children,
}) => {
  const chartInstanceRef = useRef<echarts.ECharts | null>(null);
  const { isDark } = useTheme();

  const bindChart = useCallback((instance: echarts.ECharts) => {
    chartInstanceRef.current = instance;
  }, []);

  const handleExportPng = () => {
    const chart = chartInstanceRef.current;
    if (!chart) return;
    const dataUrl = chart.getDataURL({
      type: 'png',
      pixelRatio: 2,
      backgroundColor: isDark ? '#131c2e' : '#ffffff',
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${exportFileName}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleResetZoom = () => {
    const chart = chartInstanceRef.current;
    if (!chart) return;
    chart.dispatchAction({ type: 'dataZoom', start: 0, end: 100 });
  };

  return (
    <div className="ww-bento ww-card-interactive p-5">
      <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2.5 border-b border-[var(--ww-border)] pb-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="ww-section-heading">{title}</h2>
            <span className="rounded-md border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--ww-text-secondary)]">
              {unit}
            </span>
            <DataStatusBadge status={status} />
          </div>
          {subtitle && (
            <p className="mt-1 text-xs text-[var(--ww-text-secondary)]">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 no-print">
          <span className="rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)] px-2.5 py-1 font-mono text-[10px] text-[var(--ww-text-secondary)]">
            {dateRangeLabel}
          </span>
          {showResetZoom && (
            <button
              type="button"
              onClick={handleResetZoom}
              title="Reset chart zoom"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ww-text-secondary)] hover:bg-[var(--ww-surface-elevated)] hover:text-[var(--ww-text-primary)]"
            >
              <RotateCcw className="h-3 w-3" /> Reset Zoom
            </button>
          )}
          <button
            type="button"
            onClick={handleExportPng}
            title="Export chart as PNG"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--ww-text-secondary)] hover:bg-[var(--ww-surface-elevated)] hover:text-[var(--ww-text-primary)]"
          >
            <Download className="h-3 w-3" /> PNG
          </button>
        </div>
      </div>

      {controlsSlot && <div className="mb-3.5">{controlsSlot}</div>}

      <div>{children(bindChart)}</div>
    </div>
  );
};

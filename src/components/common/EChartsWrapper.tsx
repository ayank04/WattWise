import React, { useEffect, useMemo, useRef } from 'react';
import * as echarts from 'echarts';
import { useTheme } from '../../store/ThemeContext';

interface EChartsWrapperProps {
  option: echarts.EChartsOption;
  height?: number | string;
  className?: string;
  onChartReady?: (instance: echarts.ECharts) => void;
  onElementClick?: (params: echarts.ECElementEvent) => void;
}

function applyDarkThemeColors(option: echarts.EChartsOption, isDark: boolean): echarts.EChartsOption {
  if (!isDark) {
    return {
      backgroundColor: 'transparent',
      ...option,
    };
  }

  const patchAxis = (axis: unknown): unknown => {
    if (!axis) return axis;
    const patchOne = (ax: Record<string, unknown>) => ({
      ...ax,
      axisLabel: {
        ...(ax.axisLabel as Record<string, unknown> | undefined),
        color: '#94a3b8',
      },
      axisLine: {
        ...(ax.axisLine as Record<string, unknown> | undefined),
        lineStyle: {
          ...((ax.axisLine as Record<string, unknown> | undefined)?.lineStyle as
            | Record<string, unknown>
            | undefined),
          color: '#334155',
        },
      },
      nameTextStyle: {
        ...(ax.nameTextStyle as Record<string, unknown> | undefined),
        color: '#94a3b8',
      },
      splitLine: {
        ...(ax.splitLine as Record<string, unknown> | undefined),
        lineStyle: {
          ...((ax.splitLine as Record<string, unknown> | undefined)?.lineStyle as
            | Record<string, unknown>
            | undefined),
          color: '#1e293b',
        },
      },
    });
    return Array.isArray(axis)
      ? axis.map((a) => patchOne(a as Record<string, unknown>))
      : patchOne(axis as Record<string, unknown>);
  };

  const baseLegend = option.legend as Record<string, unknown> | undefined;
  const baseTooltip = option.tooltip as Record<string, unknown> | undefined;
  const baseSeries = Array.isArray(option.series)
    ? option.series.map((s) => {
        const ser = s as Record<string, unknown>;
        const patched: Record<string, unknown> = { ...ser };
        if (ser.markArea && typeof ser.markArea === 'object') {
          const ma = ser.markArea as Record<string, unknown>;
          patched.markArea = {
            ...ma,
            label: {
              ...(ma.label as Record<string, unknown> | undefined),
              color: '#cbd5e1',
            },
          };
        }
        if (ser.markPoint && typeof ser.markPoint === 'object') {
          const mp = ser.markPoint as Record<string, unknown>;
          const mpItem = mp.itemStyle as Record<string, unknown> | undefined;
          patched.markPoint = {
            ...mp,
            itemStyle: {
              ...mpItem,
              color:
                mpItem?.color === '#0B1E36' || mpItem?.color === '#17263D'
                  ? '#0d9488'
                  : mpItem?.color,
            },
          };
        }
        return patched as echarts.SeriesOption;
      })
    : option.series;

  return {
    ...option,
    backgroundColor: 'transparent',
    textStyle: {
      ...(option.textStyle as Record<string, unknown> | undefined),
      color: '#cbd5e1',
    },
    legend: baseLegend
      ? {
          ...baseLegend,
          textStyle: {
            ...(baseLegend.textStyle as Record<string, unknown> | undefined),
            color: '#cbd5e1',
          },
          pageTextStyle: {
            color: '#94a3b8',
          },
        }
      : undefined,
    tooltip: {
      ...baseTooltip,
      backgroundColor: '#0f172a',
      borderColor: '#334155',
      borderWidth: 1,
      textStyle: {
        ...(baseTooltip?.textStyle as Record<string, unknown> | undefined),
        color: '#f1f5f9',
      },
    },
    xAxis: patchAxis(option.xAxis) as echarts.EChartsOption['xAxis'],
    yAxis: patchAxis(option.yAxis) as echarts.EChartsOption['yAxis'],
    series: baseSeries,
  };
}

export const EChartsWrapper: React.FC<EChartsWrapperProps> = ({
  option,
  height = 280,
  className = '',
  onChartReady,
  onElementClick,
}) => {
  const { isDark } = useTheme();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const readyHandlerRef = useRef(onChartReady);
  readyHandlerRef.current = onChartReady;
  const clickHandlerRef = useRef(onElementClick);
  clickHandlerRef.current = onElementClick;

  const themedOption = useMemo(() => applyDarkThemeColors(option, isDark), [option, isDark]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const chart = echarts.init(el);
    chartRef.current = chart;
    readyHandlerRef.current?.(chart);

    const handleClick = (params: echarts.ECElementEvent) => {
      clickHandlerRef.current?.(params);
    };
    chart.on('click', handleClick);

    let rafId: number | null = null;
    const observer = new ResizeObserver(() => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        chart.resize();
      });
    });
    observer.observe(el);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      chart.off('click', handleClick);
      observer.disconnect();
      chart.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (chartRef.current) {
      chartRef.current.setOption(themedOption, { notMerge: true });
    }
  }, [themedOption]);

  return (
    <div
      ref={containerRef}
      style={{ height: typeof height === 'number' ? `${height}px` : height, width: '100%' }}
      className={className}
    />
  );
};

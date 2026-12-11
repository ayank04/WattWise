import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Building2,
  Compass,
  Moon,
  Presentation,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useWattWise } from '../../store/WattWiseContext';
import { useTheme } from '../../store/ThemeContext';

interface CommandAction {
  id: string;
  label: string;
  group: 'Navigate' | 'Buildings' | 'Quick Controls';
  keywords: string;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandMenuProps {
  open: boolean;
  onClose: () => void;
}

export const CommandMenu: React.FC<CommandMenuProps> = ({ open, onClose }) => {
  const {
    buildings,
    setGlobalBuildingId,
    setPresentationStep,
    setPresentationOpen,
    resetDemo,
  } = useWattWise();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const actions = useMemo<CommandAction[]>(() => {
    const routes: CommandAction[] = [
      { id: 'r-overview', label: 'Campus Overview', group: 'Navigate', keywords: 'home dashboard kpi', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/') },
      { id: 'r-explorer', label: '3D Campus Explorer', group: 'Navigate', keywords: '3d digital twin powerhouse bmssa', icon: <Building2 className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/explorer') },
      { id: 'r-monitoring', label: 'Energy Monitoring', group: 'Navigate', keywords: 'kw kwh chart circuits', icon: <Activity className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/monitoring') },
      { id: 'r-timetable', label: 'Timetable & Occupancy', group: 'Navigate', keywords: 'schedule csv xlsx override', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/timetable') },
      { id: 'r-anomalies', label: 'Anomaly Detection', group: 'Navigate', keywords: 'unusual consumption alert waste', icon: <AlertTriangle className="h-4 w-4 text-amber-500" />, run: () => navigate('/anomalies') },
      { id: 'r-ai', label: 'AI Insights', group: 'Navigate', keywords: 'explanation forecast diagnostics', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/ai-insights') },
      { id: 'r-actions', label: 'Action Workspace', group: 'Navigate', keywords: 'approval queue task hitl', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/actions') },
      { id: 'r-ledger', label: 'Green Ledger', group: 'Navigate', keywords: 'savings financial verified carbon', icon: <BookOpenCheck className="h-4 w-4 text-[#10B981]" />, run: () => navigate('/ledger') },
      { id: 'r-mv', label: 'Savings Verification (M&V Engine)', group: 'Navigate', keywords: 'counterfactual baseline 7.2 1.2', icon: <BookOpenCheck className="h-4 w-4 text-[#10B981]" />, run: () => navigate('/mv-engine') },
      { id: 'r-passports', label: 'Savings Passports', group: 'Navigate', keywords: 'certificate pass-ww-001 audit', icon: <BookOpenCheck className="h-4 w-4 text-[#10B981]" />, run: () => navigate('/ledger?tab=passports') },
      { id: 'r-reports', label: 'Reports & Analytics', group: 'Navigate', keywords: 'csv export print', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/reports') },
      { id: 'r-hardware', label: 'Infrastructure & Gateways', group: 'Navigate', keywords: 'esp32 modbus meter', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/hardware') },
      { id: 'r-quality', label: 'Data Quality & Reading Availability', group: 'Navigate', keywords: 'completeness null missing stale', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/data-quality') },
      { id: 'r-admin', label: 'Administration', group: 'Navigate', keywords: 'tariff co2 settings role', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/admin') },
      { id: 'r-demo', label: 'Demo Control Centre', group: 'Navigate', keywords: 'inject scenario clock reset', icon: <Compass className="h-4 w-4 text-[#0D9488]" />, run: () => navigate('/demo-controls') },
    ];

    const buildingActions: CommandAction[] = [
      {
        id: 'b-all',
        label: 'Filter Scope: Entire Campus (5 Blocks)',
        group: 'Buildings',
        keywords: 'all buildings campus',
        icon: <Building2 className="h-4 w-4 text-[#0D9488]" />,
        run: () => setGlobalBuildingId('ALL'),
      },
      ...buildings.map((b) => ({
        id: `b-${b.id}`,
        label: `Focus Building: ${b.name}`,
        group: 'Buildings' as const,
        keywords: `${b.name} ${b.code} ${b.id}`,
        icon: <Building2 className="h-4 w-4 text-[#0D9488]" />,
        run: () => setGlobalBuildingId(b.id),
      })),
    ];

    const quick: CommandAction[] = [
      {
        id: 'q-presentation',
        label: 'Start Hackathon Presentation Mode',
        group: 'Quick Controls',
        keywords: 'walkthrough judge demo slides',
        icon: <Presentation className="h-4 w-4 text-[#0D9488]" />,
        run: () => {
          setPresentationStep(0);
          setPresentationOpen(true);
        },
      },
      {
        id: 'q-theme',
        label: isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        group: 'Quick Controls',
        keywords: 'dark light mode theme appearance',
        icon: isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-[#0D9488]" />,
        run: () => toggleTheme(),
      },
      {
        id: 'q-reset',
        label: 'Reset Demo Dataset',
        group: 'Quick Controls',
        keywords: 'reset baseline initial localstorage',
        icon: <RotateCcw className="h-4 w-4 text-red-500" />,
        run: () => resetDemo(),
      },
    ];

    return [...routes, ...buildingActions, ...quick];
  }, [buildings, isDark, navigate, resetDemo, setGlobalBuildingId, setPresentationOpen, setPresentationStep, toggleTheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions.slice(0, 12);
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.keywords.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  if (!open) return null;

  const execute = (item: CommandAction) => {
    item.run();
    onClose();
  };

  return (
    <div
      className="no-print modal-backdrop-enter fixed inset-0 z-[80] flex items-start justify-center bg-slate-950/55 backdrop-blur-xs pt-20 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="WattWise Quick Command Menu"
      onClick={onClose}
    >
      <div
        className="ww-glass modal-panel-enter w-full max-w-xl overflow-hidden rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--ww-border)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[#0D9488]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && filtered[activeIndex]) {
                e.preventDefault();
                execute(filtered[activeIndex]);
              } else if (e.key === 'Escape') {
                onClose();
              }
            }}
            placeholder="Jump to route, campus block, presentation, or theme…"
            aria-label="Command Menu Search"
            className="w-full bg-transparent text-sm text-[var(--ww-text-primary)] placeholder:text-[var(--ww-text-muted)] focus:outline-none border-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command menu"
            className="rounded-md p-1 text-[var(--ww-text-muted)] hover:bg-[var(--ww-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-[var(--ww-text-muted)]">
              No matching routes or commands.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => execute(item)}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                  idx === activeIndex
                    ? 'bg-[#0D9488]/12 text-[var(--ww-text-primary)]'
                    : 'text-[var(--ww-text-secondary)] hover:bg-[var(--ww-hover)]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {item.icon}
                  <span className="truncate font-medium text-[var(--ww-text-primary)]">
                    {item.label}
                  </span>
                </span>
                <span className="flex items-center gap-2 shrink-0 text-[10px] font-medium uppercase tracking-wider text-[var(--ww-text-muted)]">
                  {item.group}
                  {idx === activeIndex && <ArrowRight className="h-3 w-3 text-[#0D9488]" />}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ww-border)] px-4 py-2 text-[10px] text-[var(--ww-text-muted)]">
          <span>Use ↑ ↓ to navigate · Enter to open · Esc to close</span>
          <span className="font-mono">⌘K / Ctrl+K</span>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bell,
  BookOpenCheck,
  Building2,
  Calculator,
  Calendar,
  CalendarClock,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Cpu,
  DatabaseZap,
  FileBarChart2,
  FileCheck2,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Presentation,
  Search,
  Settings,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  UserCheck,
  UserCircle2,
  X,
  Zap,
} from 'lucide-react';
import { useWattWise } from '../../store/WattWiseContext';
import { useTheme } from '../../store/ThemeContext';
import type { UserRole } from '../../types/domain';
import { SavingsPassportModal } from '../common/SavingsPassportModal';
import { ScrollToTopButton } from '../common/ScrollToTopButton';
import { EmptyState } from '../common/EmptyState';
import { Tooltip } from '../ui/Tooltip';
import { CommandMenu, PageTransition } from '../ui';

const SIDEBAR_STORAGE_KEY = 'wattwise_sidebar_collapsed_v1';

interface NavItem {
  to: string;
  label: string;
  tooltipLabel?: string;
  icon: React.ReactNode;
  badge?: number;
  children?: NavItem[];
}

interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

const ROUTE_META: Record<string, { group: string; title: string }> = {
  '/': { group: 'Campus', title: 'Overview' },
  '/explorer': { group: 'Campus', title: '3D Campus Explorer' },
  '/monitoring': { group: 'Monitoring', title: 'Energy Monitoring' },
  '/timetable': { group: 'Monitoring', title: 'Timetable & Occupancy' },
  '/anomalies': { group: 'Intelligence', title: 'Unusual Consumption (Anomaly Detection)' },
  '/ai-insights': { group: 'Intelligence', title: 'AI Insights' },
  '/actions': { group: 'Intelligence', title: 'Action Workspace' },
  '/ledger': { group: 'Savings & Reports', title: 'Green Ledger' },
  '/mv-engine': { group: 'Savings & Reports', title: 'Savings Verification (M&V)' },
  '/reports': { group: 'Savings & Reports', title: 'Reports' },
  '/hardware': { group: 'System', title: 'Infrastructure & Data Health' },
  '/data-quality': { group: 'System', title: 'Reading Availability (Data Quality)' },
  '/admin': { group: 'System', title: 'Administration' },
  '/commercial': { group: 'System', title: 'Commercial Calculator' },
  '/demo-controls': { group: 'System', title: 'Demo Control Centre' },
};

function loadInitialSidebarCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export const AppShell: React.FC<{
  children: React.ReactNode;
  presentationOverlay?: React.ReactNode;
}> = ({ children, presentationOverlay }) => {
  const {
    campus,
    buildings,
    users,
    currentRole,
    currentActorName,
    permissions,
    setCurrentRole,
    globalBuildingId,
    setGlobalBuildingId,
    globalDateRangeDays,
    setGlobalDateRangeDays,
    anomalies,
    actions,
    notifications,
    toggleNotificationRead,
    markAllNotificationsRead,
    simulation,
    togglePauseSimulation,
    passports,
    selectedPassportId,
    setSelectedPassportId,
    presentationOpen,
    setPresentationOpen,
    setPresentationStep,
  } = useWattWise();

  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(loadInitialSidebarCollapsed);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread' | 'alerts'>('all');
  const [profileOpen, setProfileOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Persist desktop sidebar collapsed preference
  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(sidebarCollapsed));
    } catch {
      // Ignore storage errors
    }
  }, [sidebarCollapsed]);

  // Prevent background body scrolling while mobile navigation drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  // Close mobile drawer automatically on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Keyboard Ctrl+K / Cmd+K Command Menu & Escape handler across drawers, popovers & passport modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        return;
      }
      if (e.key === 'Escape') {
        if (commandOpen) setCommandOpen(false);
        if (mobileMenuOpen) setMobileMenuOpen(false);
        if (notifOpen) setNotifOpen(false);
        if (profileOpen) setProfileOpen(false);
        if (selectedPassportId) setSelectedPassportId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [commandOpen, mobileMenuOpen, notifOpen, profileOpen, selectedPassportId, setSelectedPassportId]);

  const openAnomaliesCount = anomalies.filter(
    (a) => a.reviewStatus === 'Unreviewed' || a.reviewStatus === 'Under Review'
  ).length;
  const pendingActionsCount = actions.filter(
    (a) =>
      a.status === 'Pending Review' ||
      a.status === 'Awaiting Approval' ||
      a.status === 'Assigned' ||
      a.status === 'Approved' ||
      a.status === 'In Progress'
  ).length;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const activePassport = passports.find((p) => p.id === selectedPassportId) ?? null;

  const currentUser = useMemo(
    () => users.find((u) => u.role === currentRole) ?? users[0],
    [users, currentRole]
  );

  const routeMeta = useMemo(() => {
    if (location.pathname === '/ledger' && location.search.includes('tab=passports')) {
      return { group: 'Savings & Reports', title: 'Savings Passports' };
    }
    return ROUTE_META[location.pathname] ?? { group: 'Command Centre', title: 'WattWise' };
  }, [location.pathname, location.search]);

  const navGroups: NavGroup[] = useMemo(
    () => [
      {
        id: 'campus',
        label: 'CAMPUS',
        items: [
          { to: '/', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4 shrink-0" /> },
          {
            to: '/explorer',
            label: '3D Campus Explorer',
            icon: <Building2 className="h-4 w-4 shrink-0" />,
          },
        ],
      },
      {
        id: 'monitoring',
        label: 'MONITORING',
        items: [
          {
            to: '/monitoring',
            label: 'Energy Monitoring',
            icon: <Activity className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/timetable',
            label: 'Timetable & Occupancy',
            icon: <CalendarClock className="h-4 w-4 shrink-0" />,
          },
        ],
      },
      {
        id: 'intelligence',
        label: 'INTELLIGENCE',
        items: [
          {
            to: '/anomalies',
            label: 'Anomaly Detection',
            tooltipLabel: 'Unusual Consumption (Anomaly Detection)',
            icon: <AlertTriangle className="h-4 w-4 shrink-0" />,
            badge: openAnomaliesCount,
          },
          {
            to: '/ai-insights',
            label: 'AI Insights',
            icon: <Sparkles className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/actions',
            label: 'Action Workspace',
            icon: <CheckSquare className="h-4 w-4 shrink-0" />,
            badge: pendingActionsCount,
          },
        ],
      },
      {
        id: 'savings',
        label: 'SAVINGS & REPORTS',
        items: [
          {
            to: '/ledger',
            label: 'Green Ledger',
            icon: <BookOpenCheck className="h-4 w-4 shrink-0" />,
            children: [
              {
                to: '/mv-engine',
                label: 'Savings Verification',
                tooltipLabel: 'Savings Verification (M&V Engine)',
                icon: <FlaskConical className="h-3.5 w-3.5 shrink-0" />,
              },
            ],
          },
          {
            to: '/ledger?tab=passports',
            label: 'Savings Passports',
            icon: <FileCheck2 className="h-4 w-4 shrink-0" />,
            badge: passports.length,
          },
          {
            to: '/reports',
            label: 'Reports',
            icon: <FileBarChart2 className="h-4 w-4 shrink-0" />,
          },
        ],
      },
      {
        id: 'system',
        label: 'SYSTEM',
        items: [
          {
            to: '/hardware',
            label: 'Infrastructure & Health',
            tooltipLabel: 'Infrastructure & Data Health (Devices)',
            icon: <Cpu className="h-4 w-4 shrink-0" />,
            children: [
              {
                to: '/data-quality',
                label: 'Reading Availability',
                tooltipLabel: 'Reading Availability (Data Quality)',
                icon: <DatabaseZap className="h-3.5 w-3.5 shrink-0" />,
              },
            ],
          },
          {
            to: '/admin',
            label: 'Administration',
            icon: <Settings className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/demo-controls',
            label: 'Demo Control Centre',
            icon: <Sliders className="h-4 w-4 shrink-0" />,
          },
          {
            to: '/commercial',
            label: 'Commercial Calculator',
            icon: <Calculator className="h-4 w-4 shrink-0" />,
          },
        ],
      },
    ],
    [openAnomaliesCount, pendingActionsCount, passports.length]
  );

  const roles: UserRole[] = ['Viewer', 'Reviewer', 'Action Approver', 'Administrator'];

  const toggleGroup = (id: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const isNavItemActive = (to: string): boolean => {
    if (to === '/ledger?tab=passports') {
      return location.pathname === '/ledger' && location.search.includes('tab=passports');
    }
    if (to === '/ledger') {
      return location.pathname === '/ledger' && !location.search.includes('tab=passports');
    }
    return location.pathname === to;
  };

  const filteredNotifications = useMemo(() => {
    if (notifFilter === 'unread') return notifications.filter((n) => !n.read);
    if (notifFilter === 'alerts') {
      return notifications.filter((n) => n.severity === 'critical' || n.severity === 'warning');
    }
    return notifications;
  }, [notifications, notifFilter]);

  const renderSidebarBody = (collapsed: boolean, isMobile: boolean) => (
    <>
      {/* Fixed Brand Header */}
      <div
        className={`flex shrink-0 items-center border-b border-[var(--ww-sidebar-border)] px-3 py-3.5 ${
          collapsed ? 'justify-center' : 'justify-between px-4'
        }`}
      >
        <Link
          to="/"
          onClick={() => isMobile && setMobileMenuOpen(false)}
          className="flex min-w-0 flex-1 items-center gap-2.5"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0D9488] to-[#10B981] text-white shadow-sm">
            <Zap className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold tracking-tight text-[var(--ww-sidebar-text)]">
                WattWise
              </div>
              <div className="truncate text-[10px] font-medium text-[#0D9488] dark:text-teal-300">
                Energy Intelligence
              </div>
            </div>
          )}
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="ml-1 shrink-0 rounded-md p-1.5 text-[var(--ww-sidebar-text-muted)] hover:bg-[var(--ww-sidebar-hover)] hover:text-[var(--ww-sidebar-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Campus Identity Box */}
      {!collapsed && (
        <div className="mx-3 mt-3 shrink-0 rounded-xl border border-[var(--ww-sidebar-border)] bg-[var(--ww-sidebar-surface)] px-3 py-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--ww-sidebar-text-muted)]">
              Active Campus
            </span>
            <span className="rounded border border-sky-200 bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-800 dark:border-sky-500/30 dark:bg-sky-500/20 dark:text-sky-300">
              SIMULATED
            </span>
          </div>
          <div className="mt-0.5 truncate text-xs font-semibold text-[var(--ww-sidebar-text)]">
            {campus.name}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--ww-sidebar-text-muted)]">
            5 Blocks · 20 Circuits · IST
          </div>
        </div>
      )}

      {/* Independently Scrollable Navigation Groups */}
      <nav
        aria-label={isMobile ? 'Mobile Navigation' : 'Desktop Navigation'}
        className="min-h-0 flex-1 space-y-3 overflow-y-auto sidebar-scroll px-2.5 py-3.5"
      >
        {navGroups.map((group) => {
          const isGroupCollapsed = !collapsed && !!collapsedGroups[group.id];
          return (
            <div key={group.id}>
              {!collapsed ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={!isGroupCollapsed}
                  className="mb-1 flex w-full items-center justify-between rounded-md px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--ww-sidebar-text-muted)] hover:bg-[var(--ww-sidebar-hover)] hover:text-[var(--ww-sidebar-text)]"
                >
                  <span>{group.label}</span>
                  {isGroupCollapsed ? (
                    <ChevronRight className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                </button>
              ) : (
                <div className="my-1.5 border-t border-[var(--ww-sidebar-border)]" />
              )}

              {!isGroupCollapsed && (
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const renderLink = (navItem: NavItem, isChild = false) => {
                      const navActive = isNavItemActive(navItem.to);
                      const linkEl = (
                        <Link
                          key={navItem.to}
                          to={navItem.to}
                          onClick={() => {
                            if (isMobile) setMobileMenuOpen(false);
                          }}
                          aria-current={navActive ? 'page' : undefined}
                          className={`group relative flex items-center rounded-xl py-2 text-xs font-medium transition-all duration-150 ${
                            collapsed
                              ? 'justify-center px-2'
                              : isChild
                                ? 'justify-between pl-7 pr-2.5 text-[11px]'
                                : 'justify-between px-3'
                          } ${
                            navActive
                              ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-white shadow-sm'
                              : isChild
                                ? 'text-[var(--ww-sidebar-text-muted)] hover:bg-[var(--ww-sidebar-hover)] hover:text-[var(--ww-sidebar-text)]'
                                : 'text-[var(--ww-sidebar-text)] hover:bg-[var(--ww-sidebar-hover)]'
                          }`}
                        >
                          {navActive && !collapsed && (
                            <span
                              aria-hidden="true"
                              className="absolute left-1 top-1.5 bottom-1.5 w-1 rounded-full bg-emerald-200/90"
                            />
                          )}
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`transition-transform duration-150 group-hover:scale-105 ${
                                navActive
                                  ? 'text-white'
                                  : 'text-[var(--ww-sidebar-text-muted)] group-hover:text-[var(--ww-sidebar-text)]'
                              }`}
                            >
                              {navItem.icon}
                            </span>
                            {!collapsed && <span className="truncate">{navItem.label}</span>}
                          </span>
                          {!collapsed && typeof navItem.badge === 'number' && navItem.badge > 0 && (
                            <span
                              className={`ml-1 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                navActive
                                  ? 'bg-white/20 text-white'
                                  : 'bg-amber-500 text-white'
                              }`}
                            >
                              {navItem.badge}
                            </span>
                          )}
                        </Link>
                      );
                      return collapsed ? (
                        <Tooltip
                          key={navItem.to}
                          content={navItem.tooltipLabel ?? navItem.label}
                          side="right"
                          fullWidth
                        >
                          <div className="w-full">{linkEl}</div>
                        </Tooltip>
                      ) : (
                        <React.Fragment key={navItem.to}>{linkEl}</React.Fragment>
                      );
                    };

                    return (
                      <React.Fragment key={item.to}>
                        {renderLink(item, false)}
                        {item.children && item.children.map((ch) => renderLink(ch, true))}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Fixed Bottom Dock: Presentation + Theme + Profile + Collapse */}
      <div className="shrink-0 space-y-2 border-t border-[var(--ww-sidebar-border)] p-3">
        {collapsed ? (
          <Tooltip content="Start Presentation Mode" side="right" fullWidth>
            <button
              type="button"
              onClick={() => {
                setPresentationStep(0);
                setPresentationOpen(!presentationOpen);
              }}
              aria-label="Start Presentation"
              className="flex w-full items-center justify-center rounded-xl border border-[#0D9488]/35 bg-[#0D9488]/10 p-2 text-[#0D9488] hover:bg-[#0D9488]/15 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200"
            >
              <Presentation className="h-4 w-4" />
            </button>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={() => {
              setPresentationStep(0);
              setPresentationOpen(!presentationOpen);
              if (isMobile) setMobileMenuOpen(false);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#0D9488]/35 bg-[#0D9488]/10 px-3 py-2 text-xs font-semibold text-[#0D9488] hover:bg-[#0D9488]/15 dark:border-teal-500/40 dark:bg-teal-500/15 dark:text-teal-200"
          >
            <Presentation className="h-3.5 w-3.5" />
            {presentationOpen ? 'Presentation Active' : 'Start Presentation'}
          </button>
        )}

        {!collapsed ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--ww-sidebar-border)] bg-[var(--ww-sidebar-surface)] px-2.5 py-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D9488]/15 text-[11px] font-bold text-[#0D9488] dark:text-teal-300">
                {currentActorName.slice(0, 1)}
              </span>
              <div className="min-w-0 leading-tight">
                <div className="truncate text-[11px] font-semibold text-[var(--ww-sidebar-text)]">
                  {currentActorName}
                </div>
                <div className="truncate text-[10px] text-[var(--ww-sidebar-text-muted)]">
                  {currentRole}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Sidebar switch to light mode' : 'Sidebar switch to dark mode'}
              className="rounded-lg p-1.5 text-[var(--ww-sidebar-text-muted)] hover:bg-[var(--ww-sidebar-hover)] hover:text-[var(--ww-sidebar-text)]"
            >
              {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        ) : (
          <Tooltip content={isDark ? 'Switch to light mode' : 'Switch to dark mode'} side="right" fullWidth>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Sidebar switch to light mode' : 'Sidebar switch to dark mode'}
              className="flex w-full items-center justify-center rounded-xl border border-[var(--ww-sidebar-border)] bg-[var(--ww-sidebar-surface)] p-2 text-[var(--ww-sidebar-text-muted)] hover:bg-[var(--ww-sidebar-hover)] hover:text-[var(--ww-sidebar-text)]"
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
          </Tooltip>
        )}

        {!isMobile && (
          <Tooltip content={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} side="right" fullWidth>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--ww-sidebar-border)] bg-transparent px-2.5 py-1.5 text-[11px] font-medium text-[var(--ww-sidebar-text-muted)] hover:bg-[var(--ww-sidebar-hover)] hover:text-[var(--ww-sidebar-text)]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-3.5 w-3.5" />
              ) : (
                <>
                  <PanelLeftClose className="h-3.5 w-3.5" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          </Tooltip>
        )}
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-[var(--ww-bg)] text-[var(--ww-text-primary)]">
      {/* Desktop Floating Collapsible Glass Sidebar (20px radius, 16px margin) */}
      {!presentationOpen && (
        <aside
          aria-label="Primary Sidebar Navigation"
          className={`no-print hidden lg:flex fixed left-4 top-4 bottom-4 z-40 flex-col overflow-hidden rounded-[20px] border border-[var(--ww-sidebar-border)] bg-[var(--ww-sidebar-bg)] text-[var(--ww-sidebar-text)] backdrop-blur-md shadow-[var(--ww-shadow-float)] transition-[width,background-color,border-color,color] duration-200 ease-out ${
            sidebarCollapsed ? 'w-[76px]' : 'w-[250px]'
          }`}
        >
          {renderSidebarBody(sidebarCollapsed, false)}
        </aside>
      )}

      {/* Mobile & Narrow Tablet Slide-in Navigation Drawer */}
      {!presentationOpen && (
        <div
          className={`no-print fixed inset-0 z-50 lg:hidden transition-[opacity,visibility] duration-200 ${
            mobileMenuOpen
              ? 'pointer-events-auto visible opacity-100'
              : 'pointer-events-none invisible opacity-0'
          }`}
          aria-hidden={!mobileMenuOpen}
        >
          <div
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            aria-label="Mobile Navigation Drawer"
            className={`relative flex h-full w-[292px] max-w-[88vw] flex-col border-r border-[var(--ww-sidebar-border)] bg-[var(--ww-sidebar-bg)] text-[var(--ww-sidebar-text)] shadow-2xl transition-transform duration-200 ease-out ${
              mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            {renderSidebarBody(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content Column (Automatically Adjusts Left Offset to Floating Sidebar) */}
      <div
        className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-out ${
          !presentationOpen ? (sidebarCollapsed ? 'lg:pl-[108px]' : 'lg:pl-[282px]') : ''
        }`}
      >
        {/* Full-Screen Presentation Header Masthead */}
        {presentationOpen && presentationOverlay}

        {/* Global Command Centre Top Bar */}
        {!presentationOpen && (
          <header className="sticky top-0 z-30 border-b border-[#E4E9ED] bg-white/95 px-4 py-2.5 backdrop-blur sm:px-6 no-print">
            <div className="mx-auto flex max-w-[1520px] flex-wrap items-center justify-between gap-2.5">
              {/* Left: Mobile Trigger + Campus Identity + Route Breadcrumb */}
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="rounded-md border border-[#E4E9ED] p-1.5 text-slate-600 hover:bg-[#F5F7F8] lg:hidden"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <div className="modal-header-navy hidden sm:flex items-center gap-1.5 rounded-md bg-[#17263D] px-2.5 py-1 text-[11px] font-semibold text-white">
                  <Zap className="h-3 w-3 text-[#159B77]" />
                  <span>{campus.name}</span>
                </div>

                <div className="flex items-center gap-1.5 text-xs">
                  <span className="hidden text-slate-400 md:inline">{routeMeta.group}</span>
                  <ChevronRight className="hidden h-3.5 w-3.5 text-slate-400 md:inline" />
                  <span className="truncate font-semibold text-slate-900">{routeMeta.title}</span>
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-900">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-600" />
                  SIMULATED
                </span>
              </div>

              {/* Right: Quick Command Menu, Building, Date Range, Clock, Role, Theme Toggle, Notifications, Profile */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCommandOpen(true)}
                  aria-label="Open Quick Command Menu"
                  className="hidden sm:inline-flex items-center gap-2 rounded-lg border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)] px-2.5 py-1 text-xs text-[var(--ww-text-muted)] hover:border-[#0D9488]/50 hover:text-[var(--ww-text-primary)]"
                >
                  <Search className="h-3.5 w-3.5 text-[#0D9488]" />
                  <span>Quick jump…</span>
                  <kbd className="rounded bg-[var(--ww-surface)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--ww-text-muted)] border border-[var(--ww-border)]">
                    ⌘K
                  </kbd>
                </button>

                {/* Global Building Selector */}
                <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
                  <Building2 className="h-3.5 w-3.5 text-teal-700" />
                  <select
                    value={globalBuildingId}
                    onChange={(e) => setGlobalBuildingId(e.target.value)}
                    aria-label="Global Building Selector"
                    className="bg-transparent font-medium text-slate-800 focus:outline-none"
                  >
                    <option value="ALL">Entire Campus</option>
                    {buildings.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Global Date Range Selector */}
                <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  <select
                    value={String(globalDateRangeDays)}
                    onChange={(e) =>
                      setGlobalDateRangeDays(
                        e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                      )
                    }
                    aria-label="Date Range Selector"
                    className="bg-transparent font-medium text-slate-800 focus:outline-none"
                  >
                    <option value="1">Last 24 Hours</option>
                    <option value="3">Last 3 Days</option>
                    <option value="7">Full 7 Days</option>
                  </select>
                </div>

                {/* Simulated IST Clock & Play/Pause */}
                <div className="hidden xl:flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
                  <span className="font-mono text-[11px] text-slate-700">
                    {simulation.simulatedNow.slice(5, 16).replace('T', ' ')} IST
                  </span>
                  <button
                    type="button"
                    onClick={togglePauseSimulation}
                    title={
                      simulation.isPaused ? 'Resume simulated readings' : 'Pause simulated readings'
                    }
                    className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      simulation.isPaused
                        ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        : 'bg-teal-600 text-white hover:bg-teal-500'
                    }`}
                  >
                    {simulation.isPaused ? (
                      <Play className="h-2.5 w-2.5" />
                    ) : (
                      <Pause className="h-2.5 w-2.5" />
                    )}
                    {simulation.isPaused ? 'Paused' : 'Live'}
                  </button>
                </div>

                {/* User Role Selector */}
                <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs">
                  <UserCheck className="h-3.5 w-3.5 text-slate-500" />
                  <select
                    value={currentRole}
                    onChange={(e) => setCurrentRole(e.target.value as UserRole)}
                    aria-label="User Role Selector"
                    className="bg-transparent font-semibold text-slate-900 focus:outline-none"
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Global Dark Mode Toggle Button */}
                <Tooltip content={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                    aria-pressed={isDark}
                    className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:border-teal-500 hover:text-teal-700"
                  >
                    {isDark ? (
                      <Sun className="h-4 w-4 text-amber-400" />
                    ) : (
                      <Moon className="h-4 w-4 text-slate-700" />
                    )}
                  </button>
                </Tooltip>

                {/* Notification Centre Bell */}
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setNotifOpen((v) => !v);
                  }}
                  className="relative rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                  aria-label={`Notifications (${unreadCount} unread)`}
                  aria-expanded={notifOpen}
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 font-mono text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* User Profile Menu */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      setProfileOpen((v) => !v);
                    }}
                    aria-label="User Profile Menu"
                    aria-expanded={profileOpen}
                    className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    <UserCircle2 className="h-4 w-4 text-[#0B1E36] dark:text-teal-400" />
                    <span className="hidden max-w-[110px] truncate md:inline">
                      {currentActorName}
                    </span>
                  </button>

                  {profileOpen && (
                    <div
                      role="menu"
                      className="modal-panel-enter absolute right-0 z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-xl"
                    >
                      <div className="border-b border-slate-100 pb-3">
                        <div className="font-semibold text-slate-900">{currentUser?.name}</div>
                        <div className="text-[11px] text-slate-500">{currentUser?.email}</div>
                        <div className="mt-1 inline-flex items-center gap-1 rounded bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                          <Shield className="h-3 w-3" /> {currentRole} (Demo RBAC)
                        </div>
                      </div>

                      <div className="mt-3 space-y-1 text-[11px] text-slate-600">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Active Role Capabilities
                        </div>
                        <div>
                          • Review anomalies: {permissions.canReviewAnomalies ? 'Allowed' : 'Read-only'}
                        </div>
                        <div>
                          • Approve actions: {permissions.canApproveActions ? 'Allowed' : 'Restricted'}
                        </div>
                        <div>
                          • Verify M&amp;V: {permissions.canRunVerification ? 'Allowed' : 'Restricted'}
                        </div>
                        <div>
                          • Edit config: {permissions.canEditConfig ? 'Allowed' : 'Restricted'}
                        </div>
                      </div>

                      <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            navigate('/admin');
                          }}
                          className="flex-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-medium text-slate-800 hover:bg-slate-50"
                        >
                          Role Settings
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            setPresentationStep(0);
                            setPresentationOpen(true);
                          }}
                          className="flex-1 rounded bg-[#0B1E36] px-2 py-1.5 text-[11px] font-medium text-white hover:bg-slate-800"
                        >
                          Start Presentation
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>
        )}

        {/* Standardized Content Canvas with Subtle Route Transition */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <PageTransition key={location.pathname + location.search} className="mx-auto max-w-[1480px]">
            {children}
          </PageTransition>
        </main>
      </div>

      {/* Upgraded Notification Centre Drawer */}
      {notifOpen && (
        <div
          className="modal-backdrop-enter fixed inset-0 z-[55] flex justify-end bg-slate-950/50 backdrop-blur-[2px] no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Notification Centre"
        >
          <div className="drawer-enter flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
            <div className="modal-header-navy border-b border-slate-700 bg-[#0B1E36] px-5 py-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Notification Centre</h2>
                  <p className="text-xs text-slate-300">
                    {unreadCount} unread · {notifications.length} total campus events
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 rounded border border-slate-600 bg-slate-800 px-2 py-1 text-xs font-medium text-white hover:bg-slate-700"
                  >
                    <CheckCheck className="h-3.5 w-3.5 text-teal-400" /> Mark all read
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="rounded p-1 text-slate-300 hover:bg-slate-800 hover:text-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Filter Chips */}
              <div className="mt-3 flex gap-1.5 text-[11px]">
                {(
                  [
                    { id: 'all', label: `All (${notifications.length})` },
                    { id: 'unread', label: `Unread (${unreadCount})` },
                    { id: 'alerts', label: 'Critical & Warnings' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setNotifFilter(f.id)}
                    className={`rounded px-2 py-1 font-medium transition-colors ${
                      notifFilter === f.id
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
              {filteredNotifications.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="No notifications in this view"
                    description="All notifications in this filter have been cleared or reviewed."
                  />
                </div>
              ) : (
                filteredNotifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-4 transition-colors ${n.read ? 'bg-white' : 'bg-sky-50/60 dark:bg-sky-950/35'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          n.severity === 'critical'
                            ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300'
                            : n.severity === 'warning'
                              ? 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-300'
                              : n.severity === 'success'
                                ? 'bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300'
                                : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {n.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleNotificationRead(n.id)}
                        className="text-[11px] font-medium text-sky-700 hover:underline"
                      >
                        {n.read ? 'Mark unread' : 'Mark read'}
                      </button>
                    </div>
                    <div className="mt-1.5 text-xs font-semibold text-slate-900">{n.title}</div>
                    <p className="mt-0.5 text-xs text-slate-600">{n.message}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono">
                        {n.timestamp.slice(0, 16).replace('T', ' ')} IST
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          navigate(n.targetRoute);
                        }}
                        className="font-medium text-teal-700 hover:underline"
                      >
                        Open module →
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Global Command Menu (⌘K / Ctrl+K) */}
      <CommandMenu open={commandOpen} onClose={() => setCommandOpen(false)} />

      {/* Global Savings Passport Modal */}
      <SavingsPassportModal
        passport={activePassport}
        onClose={() => setSelectedPassportId(null)}
        presentationActive={presentationOpen}
      />

      {/* Floating Smooth Scroll-to-Top Control */}
      <ScrollToTopButton />
    </div>
  );
};

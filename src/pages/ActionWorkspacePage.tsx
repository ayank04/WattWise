import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Filter,
  FlaskConical,
  Lock,
  PlayCircle,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useWattWise } from '../store/WattWiseContext';
import { PageHeader } from '../components/common/PageHeader';
import {
  AnimatedProgress,
  BentoCard,
  MetricCard,
  useToast,
} from '../components/ui';
import { EmptyState } from '../components/common/EmptyState';
import { DataStatusBadge, SeverityBadge } from '../components/common/StatusBadge';
import { DisclosureSection } from '../components/ui/DisclosureSection';
import { ActionAccountabilityTimeline } from '../components/actions/ActionAccountabilityTimeline';
import {
  ACTION_WORKSPACE_QUEUES,
  getActionQueueBucket,
  isActionOverdue,
  RECOMMENDED_CORRECTIVE_ACTIONS,
  validateActionTransition,
  type ActionWorkspaceQueue,
} from '../services/actionService';
import type { ActionDisposition, ActionStatus, AnomalySeverity } from '../types/domain';

function formatIst(ts?: string): string {
  if (!ts) return '—';
  return `${ts.slice(0, 16).replace('T', ' ')} IST`;
}

function statusPillClasses(status: ActionStatus): string {
  switch (status) {
    case 'Pending Review':
      return 'border-slate-300 bg-slate-100 text-slate-800';
    case 'Awaiting Approval':
      return 'border-orange-200 bg-orange-50 text-orange-800';
    case 'Approved':
    case 'Assigned':
      return 'border-indigo-200 bg-indigo-50 text-indigo-800';
    case 'In Progress':
      return 'border-sky-200 bg-sky-50 text-sky-800';
    case 'Completed':
      return 'border-emerald-200 bg-emerald-50 text-emerald-800';
    case 'Awaiting Verification':
      return 'border-amber-200 bg-amber-50 text-amber-800';
    case 'Verified':
      return 'border-teal-200 bg-teal-50 text-teal-800';
    case 'Closed':
      return 'border-slate-300 bg-slate-800 text-white';
    case 'Rejected':
      return 'border-red-200 bg-red-50 text-red-700';
  }
}

export const ActionWorkspacePage: React.FC = () => {
  const {
    actions,
    anomalies,
    buildings,
    verifications,
    auditEvents,
    simulation,
    permissions,
    currentRole,
    transitionAction,
    createAction,
    passports,
    setSelectedPassportId,
    globalBuildingId,
    setGlobalBuildingId,
  } = useWattWise();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const [primaryCategory, setPrimaryCategory] = useState<
    'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
  >('ALL');
  const [activeQueue, setActiveQueue] = useState<'ALL' | ActionWorkspaceQueue>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | AnomalySeverity>('ALL');
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL');
  const [overdueOnly, setOverdueOnly] = useState<boolean>(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState<boolean>(false);

  const [selectedActionId, setSelectedActionId] = useState<string>(actions[0]?.id ?? '');
  const [noteInput, setNoteInput] = useState<string>('');
  const [transitionFeedback, setTransitionFeedback] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState<boolean>(false);

  const openAnomalies = useMemo(
    () =>
      anomalies.filter(
        (a) =>
          !actions.some((act) => act.anomalyId === a.id) &&
          (globalBuildingId === 'ALL' || a.buildingId === globalBuildingId)
      ),
    [anomalies, actions, globalBuildingId]
  );
  const [formAnomalyId, setFormAnomalyId] = useState<string>(openAnomalies[0]?.id ?? '');
  const [formDisposition, setFormDisposition] = useState<ActionDisposition>('Valid issue');
  const [formReason, setFormReason] = useState<string>(
    'Verified unscheduled load pattern requiring operator inspection.'
  );
  const [formRecAction, setFormRecAction] = useState<string>(RECOMMENDED_CORRECTIVE_ACTIONS[0]);
  const [formOwner, setFormOwner] = useState<string>('Suresh K. (HVAC Technician)');
  const [formDueDate, setFormDueDate] = useState<string>('2026-12-11');

  useEffect(() => {
    if (openAnomalies.length > 0 && !openAnomalies.some((a) => a.id === formAnomalyId)) {
      setFormAnomalyId(openAnomalies[0].id);
    }
  }, [openAnomalies, formAnomalyId]);

  const getPriority = (act: (typeof actions)[number]): AnomalySeverity =>
    act.priority ?? anomalies.find((a) => a.id === act.anomalyId)?.severity ?? 'Medium';

  const buildingScopedActions = useMemo(
    () =>
      globalBuildingId === 'ALL'
        ? actions
        : actions.filter((a) => a.buildingId === globalBuildingId),
    [actions, globalBuildingId]
  );

  const operationalKpis = useMemo(() => {
    const pendingApprovals = buildingScopedActions.filter(
      (a) => a.status === 'Pending Review' || a.status === 'Awaiting Approval'
    ).length;
    const overdueCount = buildingScopedActions.filter((a) =>
      isActionOverdue(a, simulation.simulatedNow)
    ).length;
    const inProgressCount = buildingScopedActions.filter(
      (a) => a.status === 'Assigned' || a.status === 'Approved' || a.status === 'In Progress'
    ).length;
    const completedCount = buildingScopedActions.filter((a) =>
      ['Completed', 'Awaiting Verification', 'Verified', 'Closed'].includes(a.status)
    ).length;

    return {
      pendingApprovals,
      overdueCount,
      inProgressCount,
      completedCount,
    };
  }, [buildingScopedActions, simulation.simulatedNow]);

  const queueCounts = useMemo(() => {
    const counts: Record<ActionWorkspaceQueue, number> = {
      'Pending review': 0,
      'Awaiting approval': 0,
      Assigned: 0,
      'In progress': 0,
      Completed: 0,
      'Awaiting verification': 0,
      Closed: 0,
    };
    buildingScopedActions.forEach((a) => {
      counts[getActionQueueBucket(a.status)] += 1;
    });
    return counts;
  }, [buildingScopedActions]);

  const ownerOptions = useMemo(
    () => Array.from(new Set(actions.map((a) => a.owner))).sort(),
    [actions]
  );

  const filteredActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return buildingScopedActions.filter((a) => {
      if (
        primaryCategory === 'PENDING' &&
        !['Pending Review', 'Awaiting Approval'].includes(a.status)
      ) {
        return false;
      }
      if (
        primaryCategory === 'IN_PROGRESS' &&
        !['Approved', 'Assigned', 'In Progress'].includes(a.status)
      ) {
        return false;
      }
      if (
        primaryCategory === 'COMPLETED' &&
        !['Completed', 'Awaiting Verification', 'Verified', 'Closed'].includes(a.status)
      ) {
        return false;
      }
      if (activeQueue !== 'ALL' && getActionQueueBucket(a.status) !== activeQueue) {
        return false;
      }
      if (priorityFilter !== 'ALL' && getPriority(a) !== priorityFilter) {
        return false;
      }
      if (ownerFilter !== 'ALL' && a.owner !== ownerFilter) {
        return false;
      }
      if (overdueOnly && !isActionOverdue(a, simulation.simulatedNow)) {
        return false;
      }
      if (q) {
        const hay = `${a.id} ${a.anomalyId} ${a.buildingName} ${a.circuitName} ${a.owner} ${a.recommendedAction} ${a.dispositionReason ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    buildingScopedActions,
    primaryCategory,
    activeQueue,
    priorityFilter,
    ownerFilter,
    overdueOnly,
    searchQuery,
    simulation.simulatedNow,
  ]);

  const selectedAction =
    filteredActions.find((a) => a.id === selectedActionId) ?? filteredActions[0] ?? null;

  useEffect(() => {
    if (selectedAction && selectedAction.id !== selectedActionId) {
      setSelectedActionId(selectedAction.id);
    }
    setTransitionFeedback(null);
  }, [selectedAction?.id]);

  const linkedAnomaly = selectedAction
    ? anomalies.find((a) => a.id === selectedAction.anomalyId)
    : undefined;

  const linkedVerification = selectedAction
    ? verifications.find((v) => v.actionId === selectedAction.id)
    : undefined;

  const linkedPassport = selectedAction
    ? passports.find((p) => p.sourceReferences.includes(selectedAction.id))
    : undefined;

  const matchingAuditEvents = useMemo(() => {
    if (!selectedAction) return [];
    return auditEvents.filter(
      (ev) => ev.entityId === selectedAction.id || ev.entityId === selectedAction.anomalyId
    );
  }, [auditEvents, selectedAction]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAnomaly =
      openAnomalies.find((a) => a.id === formAnomalyId) ?? openAnomalies[0];
    if (!targetAnomaly) return;
    const created = createAction({
      anomaly: targetAnomaly,
      disposition: formDisposition,
      dispositionReason: formReason,
      recommendedAction: formRecAction,
      owner: formOwner,
      notes: 'Submitted via Action Workspace.',
      dueDate: formDueDate,
    });
    setActiveQueue('ALL');
    setPrimaryCategory('ALL');
    setSelectedActionId(created.id);
    setShowNewForm(false);
    setTransitionFeedback(
      `Created ${created.id} (${created.status}) linked to ${targetAnomaly.id}.`
    );
    pushToast(`Created action ${created.id} (${created.status}).`, 'success');
  };

  const handleTransition = (targetStatus: ActionStatus) => {
    if (!selectedAction) return;
    const guard = validateActionTransition(selectedAction, targetStatus, permissions);
    if (!guard.allowed) {
      setTransitionFeedback(guard.reason ?? 'Transition not permitted.');
      pushToast(guard.reason ?? 'Transition not permitted.', 'warning');
      return;
    }
    if (targetStatus === 'Completed' && !noteInput.trim()) {
      setTransitionFeedback(
        'Please enter operator completion notes before recording completion.'
      );
      pushToast('Completion notes required before closing field step.', 'warning');
      return;
    }
    transitionAction(selectedAction.id, targetStatus, noteInput.trim() || undefined);
    setNoteInput('');
    setTransitionFeedback(`Recorded transition to "${targetStatus}" (${currentRole}).`);
    pushToast(`Action ${selectedAction.id} moved to ${targetStatus}.`, 'success');
  };

  const resetFilters = () => {
    setPrimaryCategory('ALL');
    setActiveQueue('ALL');
    setSearchQuery('');
    setPriorityFilter('ALL');
    setOwnerFilter('ALL');
    setOverdueOnly(false);
    setGlobalBuildingId('ALL');
  };

  const hasFilters =
    primaryCategory !== 'ALL' ||
    activeQueue !== 'ALL' ||
    searchQuery.trim() !== '' ||
    priorityFilter !== 'ALL' ||
    ownerFilter !== 'ALL' ||
    overdueOnly ||
    globalBuildingId !== 'ALL';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Action Workspace"
        breadcrumb={['WattWise Demo Campus', 'Intelligence', 'Action Workspace']}
        helpText="Human-in-the-loop operational queue enforcing sequential approval, field execution, completion notes, and savings verification. No autonomous circuit switching."
        description="Track corrective actions from human approval to field completion and savings verification."
        status="SIMULATED"
        statusSuffix={`Role: ${currentRole}`}
        actions={
          openAnomalies.length > 0 && (
            <button
              onClick={() => setShowNewForm((v) => !v)}
              disabled={!permissions.canCreateActions}
              title={
                !permissions.canCreateActions
                  ? 'Requires Reviewer, Action Approver, or Administrator role'
                  : 'Create corrective action from open anomaly'
              }
              className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md bg-[#17263D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#213554] disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> New Action
            </button>
          )
        }
      />

      {/* Three Primary Action Summary Cards: Pending, In Progress, Completed */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label="Pending Actions"
          numericValue={operationalKpis.pendingApprovals}
          decimals={0}
          subtext={`Awaiting human review or approval · ${operationalKpis.overdueCount} overdue`}
          accent={operationalKpis.pendingApprovals > 0 ? 'orange' : 'teal'}
          icon={<UserCheck className="h-4 w-4" />}
        />
        <MetricCard
          label="In-Progress Actions"
          numericValue={operationalKpis.inProgressCount}
          decimals={0}
          subtext="Approved and assigned to technicians"
          accent="default"
          icon={<PlayCircle className="h-4 w-4" />}
        />
        <MetricCard
          label="Completed Actions"
          numericValue={operationalKpis.completedCount}
          decimals={0}
          subtext="Ready for or closed via Savings Verification"
          accent="teal"
          icon={<ClipboardCheck className="h-4 w-4" />}
        />
      </div>

      {/* Create Action Form */}
      {showNewForm && openAnomalies.length > 0 && (
        <form
          onSubmit={handleCreate}
          className="ww-card border-teal-200 dark:border-teal-800 bg-teal-50/40 dark:bg-teal-950/20 p-5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#17263D] dark:text-slate-100">
              Propose Corrective Action from Open Anomaly
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="mb-1 block text-slate-600 dark:text-slate-300">Associated Anomaly</label>
              <select
                value={
                  openAnomalies.some((a) => a.id === formAnomalyId)
                    ? formAnomalyId
                    : (openAnomalies[0]?.id ?? '')
                }
                onChange={(e) => setFormAnomalyId(e.target.value)}
                className="w-full rounded border border-[#E4E9ED] bg-white px-2.5 py-1.5"
              >
                {openAnomalies.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.severity}] {a.id} · {a.buildingName} — {a.circuitName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-slate-600 dark:text-slate-300">Reviewer Disposition</label>
              <select
                value={formDisposition}
                onChange={(e) => setFormDisposition(e.target.value as ActionDisposition)}
                className="w-full rounded border border-[#E4E9ED] bg-white px-2.5 py-1.5"
              >
                <option value="Valid issue">Valid issue</option>
                <option value="Needs more information">Needs more information</option>
                <option value="Legitimate operation">Legitimate operation</option>
                <option value="False alert">False alert</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-slate-600 dark:text-slate-300">Due Date</label>
              <input
                type="date"
                required
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                className="w-full rounded border border-[#E4E9ED] bg-white px-2.5 py-1.5 font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-slate-600 dark:text-slate-300">Proposed Corrective Action</label>
              <select
                value={formRecAction}
                onChange={(e) => setFormRecAction(e.target.value)}
                className="w-full rounded border border-[#E4E9ED] bg-white px-2.5 py-1.5"
              >
                {RECOMMENDED_CORRECTIVE_ACTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-slate-600 dark:text-slate-300">Assigned Owner</label>
              <input
                type="text"
                required
                value={formOwner}
                onChange={(e) => setFormOwner(e.target.value)}
                className="w-full rounded border border-[#E4E9ED] bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-600 dark:text-slate-300">Reason</label>
              <input
                type="text"
                required
                value={formReason}
                onChange={(e) => setFormReason(e.target.value)}
                className="w-full rounded border border-[#E4E9ED] bg-white px-2.5 py-1.5"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="rounded border border-[#E4E9ED] bg-white px-3 py-1.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-[#087F78] px-3 py-1.5 font-medium text-white hover:bg-[#066963]"
            >
              Submit Action Proposal
            </button>
          </div>
        </form>
      )}

      {/* Simplified Queue Tabs + Filter Bar */}
      <BentoCard padding="sm" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: `All (${buildingScopedActions.length})` },
                { id: 'PENDING', label: `Pending (${operationalKpis.pendingApprovals})` },
                { id: 'IN_PROGRESS', label: `In Progress (${operationalKpis.inProgressCount})` },
                { id: 'COMPLETED', label: `Completed (${operationalKpis.completedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveQueue('ALL');
                  setPrimaryCategory(tab.id);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                  primaryCategory === tab.id && activeQueue === 'ALL'
                    ? 'bg-[#0D9488] text-white shadow-2xs'
                    : 'bg-[var(--ww-surface-elevated)] text-[var(--ww-text-secondary)] hover:text-[var(--ww-text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--ww-text-secondary)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search action, circuit, owner…"
                aria-label="Search actions"
                className="w-48 rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] py-1.5 pl-8 pr-2.5 text-xs text-[var(--ww-text-primary)] sm:w-56"
              />
            </div>

            <select
              aria-label="Filter by Building"
              value={globalBuildingId}
              onChange={(e) => setGlobalBuildingId(e.target.value)}
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1.5 text-xs text-[var(--ww-text-primary)]"
            >
              <option value="ALL">Entire Campus</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowAdvancedFilters((v) => !v)}
              aria-expanded={showAdvancedFilters}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)] px-2.5 py-1.5 text-xs font-medium text-[var(--ww-text-primary)] hover:bg-[var(--ww-surface)]"
            >
              <Filter className="h-3.5 w-3.5 text-[#0D9488]" /> Filters
            </button>

            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#0D9488] hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {showAdvancedFilters && (
          <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--ww-border)] pt-3 text-xs sm:grid-cols-4">
            <select
              aria-label="Filter by workflow queue"
              value={activeQueue}
              onChange={(e) => setActiveQueue(e.target.value as 'ALL' | ActionWorkspaceQueue)}
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1.5 text-[var(--ww-text-primary)]"
            >
              <option value="ALL">All 7 Stage Queues</option>
              {ACTION_WORKSPACE_QUEUES.map((q) => (
                <option key={q} value={q}>
                  {q} ({queueCounts[q]})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | AnomalySeverity)}
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1.5 text-[var(--ww-text-primary)]"
            >
              <option value="ALL">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              aria-label="Filter by Owner"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-2.5 py-1.5 text-[var(--ww-text-primary)]"
            >
              <option value="ALL">All Owners</option>
              {ownerOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 px-2 py-1 text-xs text-[var(--ww-text-secondary)]">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => setOverdueOnly(e.target.checked)}
                className="rounded border-[var(--ww-border)] text-[#0D9488]"
              />
              Overdue only
            </label>
          </div>
        )}
      </BentoCard>

      {/* Main Master-Detail Operational Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Action List */}
        <div className="max-h-[720px] space-y-2 overflow-y-auto pr-1 lg:col-span-4">
          {filteredActions.length === 0 ? (
            <EmptyState
              title="No matching actions"
              description="Adjust queue category or filters to view actions."
              action={
                <button
                  onClick={resetFilters}
                  className="rounded-md bg-[#17263D] px-3 py-1.5 text-xs font-medium text-white"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            filteredActions.map((act) => {
              const isSel = act.id === selectedAction?.id;
              const prio = getPriority(act);
              const overdue = isActionOverdue(act, simulation.simulatedNow);
              return (
                <button
                  key={act.id}
                  onClick={() => setSelectedActionId(act.id)}
                  className={`ww-bento ww-card-interactive w-full p-3.5 text-left ${
                    isSel
                      ? 'border-[#0D9488] bg-[#0D9488]/[0.06] ring-2 ring-[#0D9488]/20'
                      : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <SeverityBadge severity={prio} />
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${statusPillClasses(
                        act.status
                      )}`}
                    >
                      {act.status}
                    </span>
                  </div>

                  <div className="mt-2 text-sm font-semibold text-[var(--ww-text-primary)]">
                    {act.buildingName} · {act.circuitName}
                  </div>
                  <div className="mt-1 line-clamp-1 text-xs text-[var(--ww-text-secondary)]">
                    {act.recommendedAction}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[var(--ww-text-secondary)]">
                    <span className="truncate">{act.owner}</span>
                    {overdue ? (
                      <span className="font-mono font-semibold text-red-600 dark:text-red-400">Overdue</span>
                    ) : (
                      <span className="font-mono">Due {act.dueDate}</span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Selected Action View */}
        <div className="space-y-4 lg:col-span-8">
          {selectedAction ? (
            <>
              {/* Clean Core Action Summary + HITL Progression Rail + Next Step + Sequential HITL Controls */}
              <BentoCard className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--ww-border)] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={getPriority(selectedAction)} />
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusPillClasses(
                          selectedAction.status
                        )}`}
                      >
                        {selectedAction.status}
                      </span>
                      {isActionOverdue(selectedAction, simulation.simulatedNow) && (
                        <span className="rounded-md bg-red-600 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                          OVERDUE
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 text-lg font-semibold text-[var(--ww-text-primary)]">
                      {selectedAction.buildingName} — {selectedAction.circuitName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--ww-text-secondary)]">
                      <span>
                        Responsible: <strong className="text-[var(--ww-text-primary)]">{selectedAction.owner}</strong>
                      </span>
                      <span>·</span>
                      <span>
                        Due: <strong className="font-mono">{selectedAction.dueDate}</strong>
                      </span>
                      {linkedAnomaly && (
                        <>
                          <span>·</span>
                          <button
                            type="button"
                            onClick={() => navigate(`/anomalies?id=${linkedAnomaly.id}`)}
                            className="font-medium text-[#0D9488] hover:underline"
                          >
                            View Alert Evidence
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {linkedPassport && (
                    <button
                      onClick={() => setSelectedPassportId(linkedPassport.id)}
                      className="rounded-xl bg-[#0D9488] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0F766E]"
                    >
                      Open Savings Passport ({linkedPassport.id})
                    </button>
                  )}
                </div>

                {/* 6-Stage HITL Accountability Progression Rail */}
                {(() => {
                  const stageMap: Record<ActionStatus, number> = {
                    'Pending Review': 1,
                    'Awaiting Approval': 2,
                    Approved: 3,
                    Assigned: 3,
                    'In Progress': 4,
                    Completed: 5,
                    'Awaiting Verification': 6,
                    Verified: 6,
                    Closed: 6,
                    Rejected: 2,
                  };
                  const stepIdx = stageMap[selectedAction.status] ?? 1;
                  const stages = ['Review', 'Approval', 'Assignment', 'Work', 'Completion', 'Verification'];
                  return (
                    <div className="space-y-2.5 rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/55 p-3.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[var(--ww-text-primary)]">
                          HITL Workflow Pipeline
                        </span>
                        <span className="font-mono text-[var(--ww-text-secondary)]">
                          {selectedAction.status === 'Rejected' ? 'Rejected' : `Stage ${stepIdx} / 6`}
                        </span>
                      </div>
                      <AnimatedProgress
                        value={selectedAction.status === 'Rejected' ? 2 : stepIdx}
                        max={6}
                        tone={selectedAction.status === 'Rejected' ? 'red' : 'teal'}
                      />
                      <div className="grid grid-cols-3 gap-1.5 text-[10px] sm:grid-cols-6">
                        {stages.map((st, idx) => {
                          const sNum = idx + 1;
                          const done = sNum < stepIdx || selectedAction.status === 'Verified' || selectedAction.status === 'Closed';
                          const current = sNum === stepIdx && selectedAction.status !== 'Verified' && selectedAction.status !== 'Closed';
                          return (
                            <div
                              key={st}
                              className={`rounded-lg border px-2 py-1 text-center font-medium ${
                                done
                                  ? 'border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-300'
                                  : current
                                    ? 'border-[#0D9488] bg-[#0D9488] text-white'
                                    : 'border-[var(--ww-border)] bg-[var(--ww-surface)] text-[var(--ww-text-secondary)]'
                              }`}
                            >
                              {st}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Concise Recommended Next Step */}
                <div className="rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65 p-4 text-xs">
                  <div className="ww-label text-[10px]">Recommended Next Step</div>
                  <p className="mt-1.5 text-sm font-medium text-[var(--ww-text-primary)]">
                    {selectedAction.recommendedAction}
                  </p>
                </div>

                {/* Focused Sequential Approval / Execution Control */}
                <div className="space-y-3 rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--ww-text-primary)]">
                      Human Approval &amp; Execution Gate
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--ww-text-secondary)]">
                      <Lock className="h-3 w-3" /> Sequential HITL workflow enforced ({currentRole})
                    </span>
                  </div>

                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder={
                      selectedAction.status === 'In Progress'
                        ? 'Required completion notes describing field check / fix…'
                        : 'Optional approval or operator note…'
                    }
                    className="w-full rounded-xl border border-[var(--ww-border)] bg-[var(--ww-surface)] px-3 py-2 text-xs text-[var(--ww-text-primary)] focus:border-[#0D9488] focus:outline-none"
                  />

                  {transitionFeedback && (
                    <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                      {transitionFeedback}
                    </div>
                  )}

                  {(() => {
                    const acceptCheck = validateActionTransition(
                      selectedAction,
                      'Awaiting Approval',
                      permissions
                    );
                    const approveCheck = validateActionTransition(
                      selectedAction,
                      'Assigned',
                      permissions
                    );
                    const rejectCheck = validateActionTransition(
                      selectedAction,
                      'Rejected',
                      permissions
                    );
                    const startCheck = validateActionTransition(
                      selectedAction,
                      'In Progress',
                      permissions
                    );
                    const completeCheck = validateActionTransition(
                      selectedAction,
                      'Completed',
                      permissions
                    );
                    const initVerCheck = validateActionTransition(
                      selectedAction,
                      'Awaiting Verification',
                      permissions
                    );
                    const closeCheck = validateActionTransition(
                      selectedAction,
                      'Closed',
                      permissions
                    );

                    return (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {selectedAction.status === 'Pending Review' && (
                          <button
                            type="button"
                            onClick={() => handleTransition('Awaiting Approval')}
                            disabled={!acceptCheck.allowed}
                            title={acceptCheck.reason}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#087F78] px-3.5 py-1.5 font-semibold text-white hover:bg-[#066963] disabled:opacity-40"
                          >
                            <UserCheck className="h-3.5 w-3.5" /> Accept &amp; Propose
                          </button>
                        )}

                        {selectedAction.status === 'Awaiting Approval' && (
                          <button
                            type="button"
                            onClick={() => handleTransition('Assigned')}
                            disabled={!approveCheck.allowed}
                            title={approveCheck.reason}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#087F78] px-3.5 py-1.5 font-semibold text-white hover:bg-[#066963] disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Assign
                          </button>
                        )}

                        {(selectedAction.status === 'Assigned' ||
                          selectedAction.status === 'Approved') && (
                          <button
                            type="button"
                            onClick={() => handleTransition('In Progress')}
                            disabled={!startCheck.allowed}
                            title={startCheck.reason}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#17263D] px-3.5 py-1.5 font-semibold text-white hover:bg-[#213554] disabled:opacity-40"
                          >
                            <PlayCircle className="h-3.5 w-3.5" /> Start Work
                          </button>
                        )}

                        {selectedAction.status === 'In Progress' && (
                          <button
                            type="button"
                            onClick={() => handleTransition('Completed')}
                            disabled={!completeCheck.allowed}
                            title={completeCheck.reason}
                            className="inline-flex items-center gap-1.5 rounded-md bg-[#087F78] px-3.5 py-1.5 font-semibold text-white hover:bg-[#066963] disabled:opacity-40"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" /> Record Completion
                          </button>
                        )}

                        {selectedAction.status === 'Completed' && (
                          <button
                            type="button"
                            onClick={() => handleTransition('Awaiting Verification')}
                            disabled={!initVerCheck.allowed}
                            title={initVerCheck.reason}
                            className="inline-flex items-center gap-1.5 rounded-md bg-amber-600 px-3.5 py-1.5 font-semibold text-white hover:bg-amber-500 disabled:opacity-40"
                          >
                            <Clock className="h-3.5 w-3.5" /> Initiate Verification
                          </button>
                        )}

                        {['Completed', 'Awaiting Verification', 'Verified'].includes(
                          selectedAction.status
                        ) && (
                          <button
                            type="button"
                            onClick={() => navigate('/mv-engine')}
                            disabled={!permissions.canRunVerification}
                            title={
                              !permissions.canRunVerification
                                ? 'Requires Action Approver or Administrator role'
                                : 'Open Savings Verification (M&V Engine)'
                            }
                            className="inline-flex items-center gap-1.5 rounded-md border border-[#087F78] bg-teal-50 px-3 py-1.5 font-medium text-[#087F78] hover:bg-teal-100 disabled:opacity-40"
                          >
                            <FlaskConical className="h-3.5 w-3.5" /> Verify Savings
                          </button>
                        )}

                        {['Pending Review', 'Awaiting Approval', 'Assigned', 'In Progress'].includes(
                          selectedAction.status
                        ) && (
                          <button
                            type="button"
                            onClick={() => handleTransition('Rejected')}
                            disabled={!rejectCheck.allowed}
                            title={rejectCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-3 py-1.5 font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        )}

                        {['Verified', 'Completed', 'Awaiting Verification'].includes(
                          selectedAction.status
                        ) && (
                          <button
                            type="button"
                            onClick={() => handleTransition('Closed')}
                            disabled={!closeCheck.allowed}
                            title={closeCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E4E9ED] bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            Close Action
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </BentoCard>

              {/* Collapsed Technical Section 1: Extended Metadata, System Recommendation Details & Notes */}
              <DisclosureSection
                title="System Recommendation Details, Notes &amp; Extended Metadata"
                subtitle="Justification, non-actuating safety checks, completion notes, creation/approval timestamps, and full transition matrix"
                badge={`${selectedAction.id} · Stage ${selectedAction.stage}`}
                toggleLabel={{ closed: 'Show Metadata & Notes', open: 'Hide Metadata' }}
                defaultOpen={false}
              >
                <div className="space-y-4 text-xs">
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-amber-950">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <span>
                      <strong>Non-Actuating Accountability Guardrail:</strong> WattWise never controls physical breakers or relays. Every intervention requires human review, approval, and field completion confirmation.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                      <div className="text-[11px] text-slate-500">Approval Status</div>
                      <div className="mt-1 font-semibold text-[#17263D] dark:text-slate-100">
                        {selectedAction.status === 'Rejected'
                          ? 'Rejected by Approver'
                          : selectedAction.approvedBy
                            ? `Approved by ${selectedAction.approvedBy}`
                            : 'Awaiting Action Approver'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {selectedAction.approvedAt
                          ? formatIst(selectedAction.approvedAt)
                          : 'Required before field execution'}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                      <div className="text-[11px] text-slate-500">Created / Reviewer</div>
                      <div className="mt-1 font-mono font-medium text-[#17263D] dark:text-slate-100">
                        {formatIst(selectedAction.createdAt)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Reviewer: {selectedAction.reviewerName ?? 'Human Reviewer'}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 p-3">
                      <div className="text-[11px] text-slate-500">Last Updated / Completed</div>
                      <div className="mt-1 font-mono font-medium text-[#17263D] dark:text-slate-100">
                        {formatIst(
                          selectedAction.updatedAt ??
                            selectedAction.history[selectedAction.history.length - 1]?.timestamp ??
                            selectedAction.createdAt
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Completed: {selectedAction.completedAt ? formatIst(selectedAction.completedAt) : 'Pending'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/40 dark:bg-sky-950/20 p-3.5">
                      <div className="font-semibold text-sky-950 dark:text-sky-200">
                        System Advisory Checks (Non-Actuating)
                      </div>
                      {linkedAnomaly?.suggestedHumanChecks ? (
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-700 dark:text-slate-300">
                          {linkedAnomaly.suggestedHumanChecks.map((chk, idx) => (
                            <li key={idx}>{chk}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-slate-600">Standard inspection checklist attached.</p>
                      )}
                    </div>

                    <div className="rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/40 dark:bg-teal-950/20 p-3.5 space-y-1.5">
                      <div className="flex items-center gap-1 font-semibold text-teal-950 dark:text-teal-200">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#087F78]" /> Operator Notes &amp; Justification
                      </div>
                      <p className="text-slate-700 dark:text-slate-300">
                        <strong>Justification:</strong>{' '}
                        {selectedAction.dispositionReason ?? 'Pending reviewer confirmation'}
                      </p>
                      <p className="text-slate-700 dark:text-slate-300">
                        <strong>Completion Notes:</strong>{' '}
                        {selectedAction.completionNotes ?? 'Not yet recorded'}
                      </p>
                    </div>
                  </div>
                </div>
              </DisclosureSection>

              {/* Collapsed Technical Section 2: Approval History & Audit Trail */}
              <DisclosureSection
                title="Approval History &amp; Audit Trail"
                subtitle="9-stage chronological accountability timeline and persisted LocalStorage audit events"
                badge={`${matchingAuditEvents.length} events`}
                toggleLabel={{ closed: 'Show Audit Trail', open: 'Hide Audit Trail' }}
                defaultOpen={false}
              >
                <div className="space-y-5">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#17263D] dark:text-slate-100">
                        Chronological Accountability Timeline
                      </h3>
                      <DataStatusBadge status="SIMULATED" />
                    </div>
                    <ActionAccountabilityTimeline
                      action={selectedAction}
                      linkedAnomaly={linkedAnomaly}
                      linkedVerification={linkedVerification}
                    />
                  </div>

                  <div className="border-t border-[#E4E9ED] dark:border-slate-800 pt-4">
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> Recorded Audit Events ({matchingAuditEvents.length})
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Persisted in LocalStorage
                      </span>
                    </div>
                    {matchingAuditEvents.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        Transitions on {selectedAction.id} will appear here immediately.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {matchingAuditEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E9ED] dark:border-slate-800 bg-[#F8FAFB] dark:bg-slate-800/40 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-800 dark:text-slate-200">
                                {ev.action}
                              </span>
                              <span className="text-slate-700 dark:text-slate-300">{ev.details}</span>
                            </div>
                            <span className="font-mono text-[11px] text-slate-500">
                              {ev.actor} ({ev.role}) · {formatIst(ev.timestamp)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </DisclosureSection>
            </>
          ) : (
            <EmptyState
              title="Select an action from the queue"
              description="Choose any corrective action on the left to inspect its status and approve or complete work."
            />
          )}
        </div>
      </div>
    </div>
  );
};

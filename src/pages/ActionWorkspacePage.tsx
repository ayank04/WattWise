import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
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

  // Workspace queue & filter states
  const [primaryCategory, setPrimaryCategory] = useState<
    'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED'
  >('ALL');
  const [activeQueue, setActiveQueue] = useState<'ALL' | ActionWorkspaceQueue>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<'ALL' | AnomalySeverity>('ALL');
  const [ownerFilter, setOwnerFilter] = useState<string>('ALL');
  const [overdueOnly, setOverdueOnly] = useState<boolean>(false);

  const [selectedActionId, setSelectedActionId] = useState<string>(actions[0]?.id ?? '');
  const [noteInput, setNoteInput] = useState<string>('');
  const [transitionFeedback, setTransitionFeedback] = useState<string | null>(null);
  const [showNewForm, setShowNewForm] = useState<boolean>(false);

  // Create action form state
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

  // Scoped base by global building filter
  const buildingScopedActions = useMemo(
    () =>
      globalBuildingId === 'ALL'
        ? actions
        : actions.filter((a) => a.buildingId === globalBuildingId),
    [actions, globalBuildingId]
  );

  const buildingScopedAnomalies = useMemo(
    () =>
      globalBuildingId === 'ALL'
        ? anomalies
        : anomalies.filter((a) => a.buildingId === globalBuildingId),
    [anomalies, globalBuildingId]
  );

  // Compact operational KPIs
  const operationalKpis = useMemo(() => {
    const unreviewedAlerts = buildingScopedAnomalies.filter(
      (a) => a.reviewStatus === 'Unreviewed'
    ).length;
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
    const verificationPendingCount = buildingScopedActions.filter(
      (a) => a.status === 'Completed' || a.status === 'Awaiting Verification'
    ).length;

    return {
      unreviewedAlerts,
      pendingApprovals,
      overdueCount,
      inProgressCount,
      completedCount,
      verificationPendingCount,
    };
  }, [buildingScopedAnomalies, buildingScopedActions, simulation.simulatedNow]);

  // Queue counts (before queue tab filtering, synced to building/search/priority/owner)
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

  // Filtered actions list
  const filteredActions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return buildingScopedActions.filter((a) => {
      if (primaryCategory === 'PENDING' && !['Pending Review', 'Awaiting Approval'].includes(a.status)) {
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
    setSelectedActionId(created.id);
    setShowNewForm(false);
    setTransitionFeedback(
      `Created ${created.id} (${created.status}) linked to ${targetAnomaly.id}.`
    );
  };

  const handleTransition = (targetStatus: ActionStatus) => {
    if (!selectedAction) return;
    const guard = validateActionTransition(selectedAction, targetStatus, permissions);
    if (!guard.allowed) {
      setTransitionFeedback(guard.reason ?? 'Transition not permitted.');
      return;
    }
    if (targetStatus === 'Completed' && !noteInput.trim()) {
      setTransitionFeedback(
        'Please enter operator completion notes above before recording work completion.'
      );
      return;
    }
    transitionAction(selectedAction.id, targetStatus, noteInput.trim() || undefined);
    setNoteInput('');
    setTransitionFeedback(`Recorded transition to "${targetStatus}" (${currentRole}).`);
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
        title="Action Workspace &amp; Accountability"
        breadcrumb={['WattWise Demo Campus', 'Detection & Operations', 'Action Workspace']}
        description="Human-in-the-loop operational queue enforcing sequential review, approval, field assignment, completion notes, and counterfactual M&V verification."
        status="SIMULATED"
        statusSuffix={`${buildingScopedActions.length} Scoped Actions · Role: ${currentRole}`}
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
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0B1E36] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> New Action from Anomaly
            </button>
          )
        }
      />

      {/* Non-Actuating Accountability Guardrail Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            <strong>Zero Autonomous Switching &amp; Mandatory Audit Gate:</strong> WattWise never trips
            breakers or actuates relays. System recommendations remain hypotheses until a human
            Reviewer accepts the alert, an Action Approver approves dispatch, and field work is
            completed sequentially.
          </span>
        </div>
        <span className="rounded border border-amber-300 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
          ACTIVE ROLE: {currentRole.toUpperCase()}
        </span>
      </div>

      {/* Simplified Three-Category Action Summary Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => {
            setOverdueOnly(false);
            setActiveQueue('ALL');
            setPrimaryCategory((prev) => (prev === 'PENDING' ? 'ALL' : 'PENDING'));
          }}
          className={`rounded-xl border p-4 text-left transition ${
            primaryCategory === 'PENDING'
              ? 'border-orange-500 bg-orange-50/40 ring-1 ring-orange-500/30'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Pending</span>
            <UserCheck className="h-4 w-4 text-orange-600" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold tabular-nums text-slate-900">
              {operationalKpis.pendingApprovals}
            </span>
            <span className="text-[11px] text-slate-500">
              {operationalKpis.unreviewedAlerts} unreviewed · {operationalKpis.overdueCount} overdue
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Pending human review &amp; approval
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setOverdueOnly(false);
            setActiveQueue('ALL');
            setPrimaryCategory((prev) => (prev === 'IN_PROGRESS' ? 'ALL' : 'IN_PROGRESS'));
          }}
          className={`rounded-xl border p-4 text-left transition ${
            primaryCategory === 'IN_PROGRESS'
              ? 'border-sky-500 bg-sky-50/40 ring-1 ring-sky-500/30'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>In Progress</span>
            <PlayCircle className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold tabular-nums text-slate-900">
              {operationalKpis.inProgressCount}
            </span>
            <span className="text-[11px] text-slate-500">Approved &amp; dispatched</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Assigned technicians &amp; active checks
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setOverdueOnly(false);
            setActiveQueue('ALL');
            setPrimaryCategory((prev) => (prev === 'COMPLETED' ? 'ALL' : 'COMPLETED'));
          }}
          className={`rounded-xl border p-4 text-left transition ${
            primaryCategory === 'COMPLETED'
              ? 'border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500/30'
              : 'border-slate-200 bg-white hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Completed</span>
            <ClipboardCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="text-2xl font-bold tabular-nums text-slate-900">
              {operationalKpis.completedCount}
            </span>
            <span className="text-[11px] text-slate-500">
              {operationalKpis.verificationPendingCount} awaiting Savings Verification
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Verified interventions &amp; closed records
          </div>
        </button>
      </div>

      {/* Create Action Form */}
      {showNewForm && openAnomalies.length > 0 && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-teal-200 bg-teal-50/40 p-5 space-y-3 text-xs"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Propose Corrective Action from Open Anomaly
            </h2>
            <span className="text-[11px] text-slate-500">
              Transitions into &ldquo;Awaiting Approval&rdquo; (or &ldquo;Pending Review&rdquo; if more info requested)
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="mb-1 block text-slate-600">Associated Anomaly</label>
              <select
                value={
                  openAnomalies.some((a) => a.id === formAnomalyId)
                    ? formAnomalyId
                    : (openAnomalies[0]?.id ?? '')
                }
                onChange={(e) => setFormAnomalyId(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
              >
                {openAnomalies.map((a) => (
                  <option key={a.id} value={a.id}>
                    [{a.severity}] {a.id} · {a.buildingName} — {a.circuitName} ({a.category})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-slate-600">Reviewer Disposition</label>
              <select
                value={formDisposition}
                onChange={(e) => setFormDisposition(e.target.value as ActionDisposition)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="Valid issue">Valid issue</option>
                <option value="Needs more information">Needs more information (Pending Review)</option>
                <option value="Legitimate operation">Legitimate operation</option>
                <option value="False alert">False alert</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-slate-600">Due Date</label>
              <input
                type="date"
                required
                value={formDueDate}
                onChange={(e) => setFormDueDate(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-slate-600">Proposed Corrective Action</label>
              <select
                value={formRecAction}
                onChange={(e) => setFormRecAction(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
              >
                {RECOMMENDED_CORRECTIVE_ACTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-slate-600">Assigned Field Owner</label>
              <input
                type="text"
                required
                value={formOwner}
                onChange={(e) => setFormOwner(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-600">Reviewer Justification</label>
              <input
                type="text"
                required
                value={formReason}
                onChange={(e) => setFormReason(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="rounded border border-slate-300 bg-white px-3 py-1.5"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded bg-teal-600 px-3 py-1.5 font-medium text-white hover:bg-teal-500"
            >
              Submit Action Proposal
            </button>
          </div>
        </form>
      )}

      {/* Queue Tabs + Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveQueue('ALL')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeQueue === 'ALL'
                ? 'bg-[#0B1E36] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Queues ({buildingScopedActions.length})
          </button>
          {ACTION_WORKSPACE_QUEUES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setActiveQueue(q)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeQueue === q
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {q} ({queueCounts[q]})
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-2.5 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search action ID, anomaly, circuit, owner, SOP..."
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-teal-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by Building"
            value={globalBuildingId}
            onChange={(e) => setGlobalBuildingId(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">Building: Entire Campus</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'ALL' | AnomalySeverity)}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">Priority: All</option>
            <option value="Critical">Critical</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <div className="flex gap-2">
            <select
              aria-label="Filter by Owner"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
            >
              <option value="ALL">Owner: All</option>
              {ownerOptions.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Master-Detail Operational Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Action Queue List */}
        <div className="space-y-2.5 lg:col-span-4">
          {filteredActions.length === 0 ? (
            <EmptyState
              title="No actions match active filters"
              description="Adjust queue selection, building, priority, or owner filters to inspect other actions."
              action={
                <button
                  onClick={resetFilters}
                  className="rounded-md bg-[#0B1E36] px-3 py-1.5 text-xs font-medium text-white"
                >
                  Reset Workspace Filters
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
                  className={`ww-card w-full p-3.5 text-left transition-all ${
                    isSel
                      ? 'border-[#087F78] bg-[#087F78]/[0.05] ring-2 ring-[#087F78]/20'
                      : 'border-[#E4E9ED] bg-white hover:bg-[#F5F7F8]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold text-slate-500">
                        {act.id}
                      </span>
                      <SeverityBadge severity={prio} />
                      {overdue && (
                        <span className="rounded bg-red-600 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                          OVERDUE
                        </span>
                      )}
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 text-[10px] font-semibold ${statusPillClasses(
                        act.status
                      )}`}
                    >
                      {act.status}
                    </span>
                  </div>

                  <div className="mt-2 text-sm font-semibold text-slate-900">
                    {act.buildingName} · {act.circuitName}
                  </div>
                  <div className="mt-1 line-clamp-2 text-xs text-slate-600">
                    {act.recommendedAction}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="truncate">{act.owner}</span>
                    <span className="font-mono">Due {act.dueDate}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Selected Action Accountability Detail */}
        <div className="lg:col-span-8">
          {selectedAction ? (
            <div className="space-y-5">
              {/* Header + Full Required Metadata Grid */}
              <div className="ww-card border-[#E4E9ED] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4E9ED] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        {selectedAction.id}
                      </span>
                      <SeverityBadge severity={getPriority(selectedAction)} />
                      <span
                        className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${statusPillClasses(
                          selectedAction.status
                        )}`}
                      >
                        {selectedAction.status}
                      </span>
                      {isActionOverdue(selectedAction, simulation.simulatedNow) && (
                        <span className="rounded bg-red-600 px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                          OVERDUE (Due {selectedAction.dueDate})
                        </span>
                      )}
                      <DataStatusBadge status={selectedAction.dataStatus} />
                    </div>
                    <h2 className="mt-1.5 text-lg font-semibold text-slate-900">
                      {selectedAction.buildingName} — {selectedAction.circuitName}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span>
                        Associated Anomaly:{' '}
                        {linkedAnomaly ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/anomalies?id=${linkedAnomaly.id}`)}
                            className="font-mono font-semibold text-teal-700 underline hover:text-teal-600"
                          >
                            {selectedAction.anomalyId}
                          </button>
                        ) : (
                          <code className="font-mono font-semibold text-slate-800">
                            {selectedAction.anomalyId}
                          </code>
                        )}
                      </span>
                      <span>·</span>
                      <span>
                        Affected Circuit:{' '}
                        <strong className="font-mono">{selectedAction.circuitId}</strong>
                      </span>
                      <span>·</span>
                      <span>
                        Disposition: <strong>{selectedAction.disposition ?? 'Pending Review'}</strong>
                      </span>
                    </div>
                  </div>

                  {linkedPassport && (
                    <button
                      onClick={() => setSelectedPassportId(linkedPassport.id)}
                      className="rounded-md bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-500"
                    >
                      Open Savings Passport ({linkedPassport.id})
                    </button>
                  )}
                </div>

                {/* All 11 Required Action Metadata Fields */}
                <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-medium text-slate-500">Building &amp; Circuit</div>
                    <div className="mt-1 font-semibold text-slate-900">
                      {selectedAction.buildingName}
                    </div>
                    <div className="text-slate-600">
                      {selectedAction.circuitName} ({selectedAction.circuitId})
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-medium text-slate-500">Assigned Owner &amp; Priority</div>
                    <div className="mt-1 font-semibold text-slate-900">{selectedAction.owner}</div>
                    <div className="mt-0.5 text-slate-600">
                      Priority: <strong>{getPriority(selectedAction)}</strong> · Stage:{' '}
                      <span className="font-mono">{selectedAction.stage}</span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-medium text-slate-500">Approval Status</div>
                    <div className="mt-1 font-semibold text-slate-900">
                      {selectedAction.status === 'Rejected'
                        ? 'Rejected by Approver'
                        : selectedAction.approvedBy
                          ? `Approved by ${selectedAction.approvedBy}`
                          : 'Awaiting Action Approver'}
                    </div>
                    <div className="text-slate-600">
                      {selectedAction.approvedAt
                        ? formatIst(selectedAction.approvedAt)
                        : 'Human approval required prior to execution'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-medium text-slate-500">Due Date</div>
                    <div
                      className={`mt-1 font-mono font-semibold ${
                        isActionOverdue(selectedAction, simulation.simulatedNow)
                          ? 'text-red-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {selectedAction.dueDate}
                    </div>
                    <div className="text-slate-500">
                      {isActionOverdue(selectedAction, simulation.simulatedNow)
                        ? 'Overdue against simulated campus clock'
                        : 'Within operational target window'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-medium text-slate-500">Created Timestamp</div>
                    <div className="mt-1 font-mono font-medium text-slate-900">
                      {formatIst(selectedAction.createdAt)}
                    </div>
                    <div className="text-slate-500">
                      Reviewer: {selectedAction.reviewerName ?? 'Human Reviewer'}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="text-[11px] font-medium text-slate-500">Last Updated Timestamp</div>
                    <div className="mt-1 font-mono font-medium text-slate-900">
                      {formatIst(
                        selectedAction.updatedAt ??
                          selectedAction.history[selectedAction.history.length - 1]?.timestamp ??
                          selectedAction.createdAt
                      )}
                    </div>
                    <div className="text-slate-500">
                      Completed:{' '}
                      {selectedAction.completedAt
                        ? formatIst(selectedAction.completedAt)
                        : 'Pending field completion'}
                    </div>
                  </div>
                </div>

                {/* System Recommendation vs Human Approved Accountability Split */}
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
                  <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold uppercase tracking-wider text-[10px] text-sky-900">
                        System Recommendation (Advisory Only)
                      </span>
                      <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-sky-800 border border-sky-200">
                        NON-ACTUATING
                      </span>
                    </div>
                    <p className="mt-1.5 font-medium text-slate-900">
                      {selectedAction.recommendedAction}
                    </p>
                    {linkedAnomaly?.suggestedHumanChecks && (
                      <ul className="mt-2 list-disc pl-4 space-y-0.5 text-[11px] text-slate-600">
                        {linkedAnomaly.suggestedHumanChecks.slice(0, 2).map((chk, idx) => (
                          <li key={idx}>{chk}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="rounded-lg border border-teal-200 bg-teal-50/50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold uppercase tracking-wider text-[10px] text-teal-900">
                        Human Accountability &amp; Completion Record
                      </span>
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
                    </div>
                    <div className="mt-1.5 text-slate-800">
                      <strong>Justification:</strong>{' '}
                      {selectedAction.dispositionReason ?? 'Pending reviewer confirmation'}
                    </div>
                    <div className="mt-1.5 text-slate-800">
                      <strong>Completion Notes:</strong>{' '}
                      {selectedAction.completionNotes ? (
                        <span className="text-slate-900">{selectedAction.completionNotes}</span>
                      ) : (
                        <span className="italic text-slate-500">
                          Not yet recorded (requires prior Approval + Start Work transition)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Enforced Sequential Workflow Transition Controls */}
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-800">
                      Sequential Operational Transitions &amp; Operator Note
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Lock className="h-3 w-3" /> Strict HITL guard active
                    </div>
                  </div>

                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder={
                      selectedAction.status === 'In Progress'
                        ? 'Required completion notes describing field check / outcome...'
                        : 'Optional operator or approver note to record in audit trail...'
                    }
                    className="mb-3 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
                  />

                  {transitionFeedback && (
                    <div className="mb-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">
                      {transitionFeedback}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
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
                        <>
                          <button
                            type="button"
                            onClick={() => handleTransition('Awaiting Approval')}
                            disabled={!acceptCheck.allowed}
                            title={acceptCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <UserCheck className="h-3.5 w-3.5 text-indigo-600" /> Accept &amp; Propose
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTransition('Assigned')}
                            disabled={!approveCheck.allowed}
                            title={approveCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-500 disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve &amp; Assign
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTransition('In Progress')}
                            disabled={!startCheck.allowed}
                            title={startCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-900 hover:bg-sky-100 disabled:opacity-40"
                          >
                            <PlayCircle className="h-3.5 w-3.5 text-sky-600" /> Start Work
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTransition('Completed')}
                            disabled={!completeCheck.allowed}
                            title={completeCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md bg-[#0B1E36] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" /> Record Completion
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTransition('Awaiting Verification')}
                            disabled={!initVerCheck.allowed}
                            title={initVerCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-40"
                          >
                            <Clock className="h-3.5 w-3.5 text-amber-700" /> Initiate Verification
                          </button>

                          <button
                            type="button"
                            onClick={() => navigate('/mv-engine')}
                            disabled={!permissions.canRunVerification}
                            title={
                              !permissions.canRunVerification
                                ? 'Requires Action Approver or Administrator role'
                                : 'Evaluate counterfactual savings in M&V Engine'
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-teal-600 bg-teal-50 px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100 disabled:opacity-40"
                          >
                            <FlaskConical className="h-3.5 w-3.5" /> Verify in M&amp;V Engine
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTransition('Rejected')}
                            disabled={!rejectCheck.allowed}
                            title={rejectCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTransition('Closed')}
                            disabled={!closeCheck.allowed}
                            title={closeCheck.reason}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          >
                            Close Action
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Approval History & Audit Trail (Progressive Disclosure) */}
              <DisclosureSection
                title="Approval History &amp; Audit Trail"
                subtitle="9-stage chronological accountability timeline and persisted LocalStorage audit events"
                badge={`${matchingAuditEvents.length} events`}
                defaultOpen={false}
              >
                <div className="space-y-5">
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          Chronological Accountability Timeline
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          9-stage audit progression with role attribution and timestamps from alert generation to closure.
                        </p>
                      </div>
                      <DataStatusBadge status="SIMULATED" />
                    </div>
                    <ActionAccountabilityTimeline
                      action={selectedAction}
                      linkedAnomaly={linkedAnomaly}
                      linkedVerification={linkedVerification}
                    />
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> Recorded Audit Events ({matchingAuditEvents.length})
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Persisted in LocalStorage audit log
                      </span>
                    </div>
                    {matchingAuditEvents.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        All transitions on {selectedAction.id} will appear here immediately.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {matchingAuditEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-800">
                                {ev.action}
                              </span>
                              <span className="text-slate-700">{ev.details}</span>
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
            </div>
          ) : (
            <EmptyState
              title="Select an action from the queue"
              description="Choose any corrective action on the left to inspect its accountability metadata, sequential workflow gates, and audit trail."
            />
          )}
        </div>
      </div>
    </div>
  );
};

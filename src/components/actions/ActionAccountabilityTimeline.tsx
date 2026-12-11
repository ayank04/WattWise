import React from 'react';
import { CheckCircle2, Circle, Clock, ShieldCheck, XCircle } from 'lucide-react';
import type { Action, Anomaly, UserRole, Verification } from '../../types/domain';

interface ActionAccountabilityTimelineProps {
  action: Action;
  linkedAnomaly?: Anomaly;
  linkedVerification?: Verification;
}

interface TimelineMilestone {
  step: number;
  label: string;
  state: 'done' | 'current' | 'rejected' | 'pending';
  timestamp?: string;
  actor?: string;
  roleLabel?: UserRole | 'System Rules Engine' | 'Pending Role';
  summary: string;
}

function formatTs(ts?: string): string {
  if (!ts) return 'Pending';
  return `${ts.slice(0, 16).replace('T', ' ')} IST`;
}

export const ActionAccountabilityTimeline: React.FC<ActionAccountabilityTimelineProps> = ({
  action,
  linkedAnomaly,
  linkedVerification,
}) => {
  const findHistory = (pred: (h: Action['history'][number]) => boolean) =>
    action.history.find(pred);

  const alertEntry = findHistory((h) => h.stage === 'Alert created');
  const reviewEntry = findHistory((h) => h.stage === 'Human review');
  const dispositionEntry = findHistory((h) => h.stage === 'Disposition');
  const approvalEntry = findHistory(
    (h) =>
      h.stage === 'Action approval' ||
      h.summary.startsWith('Assigned:') ||
      h.summary.startsWith('Approved:')
  );
  const startEntry = findHistory(
    (h) =>
      h.summary.startsWith('In Progress:') ||
      h.summary.toLowerCase().includes('work started') ||
      (h.stage === 'Assignment' && h.summary.includes('In Progress'))
  );
  const completionEntry = findHistory((h) => h.stage === 'Completion');
  const verInitEntry = findHistory(
    (h) => h.stage === 'Verification' || h.summary.startsWith('Awaiting Verification:')
  );
  const closureEntry = findHistory((h) => h.stage === 'Closure');

  const isRejected = action.status === 'Rejected';
  const isApprovedOrBeyond = Boolean(action.approvedAt || action.approvedBy) ||
    ['Assigned', 'Approved', 'In Progress', 'Completed', 'Awaiting Verification', 'Verified', 'Closed'].includes(
      action.status
    );
  const isStartedOrBeyond = ['In Progress', 'Completed', 'Awaiting Verification', 'Verified', 'Closed'].includes(
    action.status
  );
  const isCompletedOrBeyond =
    Boolean(action.completedAt) ||
    ['Completed', 'Awaiting Verification', 'Verified', 'Closed'].includes(action.status);
  const isVerificationInitiated =
    Boolean(linkedVerification) ||
    Boolean(verInitEntry) ||
    ['Awaiting Verification', 'Verified', 'Closed'].includes(action.status);
  const isTerminal = ['Verified', 'Closed', 'Rejected'].includes(action.status);

  const alertAccepted =
    action.status !== 'Pending Review' &&
    action.disposition !== undefined &&
    action.disposition !== 'Needs more information';

  const milestones: TimelineMilestone[] = [
    {
      step: 1,
      label: 'Alert generated',
      state: 'done',
      timestamp: alertEntry?.timestamp ?? linkedAnomaly?.detectionTimestamp ?? action.createdAt,
      actor: alertEntry?.actor ?? 'WattWise Rules Engine',
      roleLabel: 'System Rules Engine',
      summary:
        alertEntry?.summary ??
        `Anomaly ${action.anomalyId} flagged on ${action.buildingName} — ${action.circuitName}.`,
    },
    {
      step: 2,
      label: 'Reviewer assigned',
      state: reviewEntry || action.reviewerName ? 'done' : 'current',
      timestamp: reviewEntry?.timestamp ?? action.reviewedAt ?? action.createdAt,
      actor: reviewEntry?.actor ?? action.reviewerName ?? action.owner,
      roleLabel: reviewEntry?.role ?? 'Reviewer',
      summary:
        reviewEntry?.summary ??
        `Triage assigned to ${action.reviewerName ?? 'Human Reviewer'}.`,
    },
    {
      step: 3,
      label: 'Alert accepted',
      state: alertAccepted ? 'done' : action.status === 'Pending Review' ? 'current' : 'pending',
      timestamp: alertAccepted ? dispositionEntry?.timestamp ?? action.reviewedAt ?? action.createdAt : undefined,
      actor: alertAccepted ? dispositionEntry?.actor ?? action.reviewerName : undefined,
      roleLabel: alertAccepted ? dispositionEntry?.role ?? 'Reviewer' : 'Pending Role',
      summary: alertAccepted
        ? `Disposition recorded: ${action.disposition}. ${action.dispositionReason ?? ''}`.trim()
        : 'Awaiting reviewer confirmation (currently needs additional context before acceptance).',
    },
    {
      step: 4,
      label: 'Corrective action proposed',
      state: action.status === 'Pending Review' ? 'pending' : 'done',
      timestamp: action.status === 'Pending Review' ? undefined : dispositionEntry?.timestamp ?? action.createdAt,
      actor: action.status === 'Pending Review' ? undefined : dispositionEntry?.actor ?? action.reviewerName,
      roleLabel: action.status === 'Pending Review' ? 'Pending Role' : dispositionEntry?.role ?? 'Reviewer',
      summary:
        action.status === 'Pending Review'
          ? 'Human reviewer must accept alert and propose a non-autonomous corrective step.'
          : `Proposed SOP: "${action.recommendedAction}" · Designated Owner: ${action.owner}.`,
    },
    {
      step: 5,
      label: 'Action approved',
      state: isRejected
        ? 'rejected'
        : isApprovedOrBeyond
          ? 'done'
          : action.status === 'Awaiting Approval'
            ? 'current'
            : 'pending',
      timestamp: isRejected ? closureEntry?.timestamp ?? action.updatedAt : action.approvedAt ?? approvalEntry?.timestamp,
      actor: isRejected ? closureEntry?.actor : action.approvedBy ?? approvalEntry?.actor,
      roleLabel: isRejected
        ? closureEntry?.role ?? 'Action Approver'
        : isApprovedOrBeyond
          ? approvalEntry?.role ?? 'Action Approver'
          : 'Action Approver',
      summary: isRejected
        ? closureEntry?.summary ?? 'Proposed action rejected by Action Approver.'
        : isApprovedOrBeyond
          ? `Approved & assigned by ${action.approvedBy ?? approvalEntry?.actor ?? 'Action Approver'} (no remote switching).`
          : 'Requires Action Approver or Administrator authorization before field execution.',
    },
    {
      step: 6,
      label: 'Work started',
      state: isRejected
        ? 'pending'
        : isStartedOrBeyond
          ? 'done'
          : action.status === 'Assigned' || action.status === 'Approved'
            ? 'current'
            : 'pending',
      timestamp: isStartedOrBeyond ? startEntry?.timestamp ?? action.updatedAt : undefined,
      actor: isStartedOrBeyond ? startEntry?.actor ?? action.owner : undefined,
      roleLabel: isStartedOrBeyond ? startEntry?.role ?? 'Reviewer' : 'Pending Role',
      summary: isStartedOrBeyond
        ? startEntry?.summary ?? `Field execution started by ${action.owner}.`
        : 'Waiting for assigned owner to start approved field intervention.',
    },
    {
      step: 7,
      label: 'Work completed',
      state: isRejected
        ? 'pending'
        : isCompletedOrBeyond
          ? 'done'
          : action.status === 'In Progress'
            ? 'current'
            : 'pending',
      timestamp: isCompletedOrBeyond ? action.completedAt ?? completionEntry?.timestamp : undefined,
      actor: isCompletedOrBeyond ? completionEntry?.actor ?? action.owner : undefined,
      roleLabel: isCompletedOrBeyond ? completionEntry?.role ?? 'Reviewer' : 'Pending Role',
      summary: isCompletedOrBeyond
        ? action.completionNotes ?? completionEntry?.summary ?? 'Field work completed and documented.'
        : 'Blocked until approval & active work transitions are recorded with completion notes.',
    },
    {
      step: 8,
      label: 'Verification initiated',
      state: isRejected
        ? 'pending'
        : isVerificationInitiated
          ? 'done'
          : action.status === 'Completed'
            ? 'current'
            : 'pending',
      timestamp: isVerificationInitiated
        ? linkedVerification?.verifiedAt ?? verInitEntry?.timestamp ?? action.updatedAt
        : undefined,
      actor: isVerificationInitiated
        ? verInitEntry?.actor ?? 'WattWise M&V Engine'
        : undefined,
      roleLabel: isVerificationInitiated ? verInitEntry?.role ?? 'Action Approver' : 'Action Approver',
      summary: linkedVerification
        ? `Counterfactual M&V completed (${linkedVerification.id}): ${linkedVerification.savingsKwh} kWh difference (${linkedVerification.resultStatus}).`
        : action.status === 'Awaiting Verification'
          ? 'Counterfactual M&V verification initiated; awaiting reporting-window evaluation.'
          : 'Post-action counterfactual M&V starts once completion is recorded.',
    },
    {
      step: 9,
      label: 'Final status',
      state: action.status === 'Rejected' ? 'rejected' : isTerminal ? 'done' : 'pending',
      timestamp: isTerminal ? action.updatedAt ?? closureEntry?.timestamp ?? action.completedAt : undefined,
      actor: isTerminal ? closureEntry?.actor ?? action.approvedBy : undefined,
      roleLabel: isTerminal ? closureEntry?.role ?? 'Action Approver' : 'Action Approver',
      summary:
        action.status === 'Closed'
          ? `Closed — ${closureEntry?.summary ?? 'Operational & M&V accountability loop finalized.'}`
          : action.status === 'Verified'
            ? `Verified (Demo) — Savings Passport minted; ready for formal administrative closure.`
            : action.status === 'Rejected'
              ? 'Rejected — Closed without field dispatch.'
              : `Current pipeline state: ${action.status}.`,
    },
  ];

  return (
    <div className="space-y-2.5">
      {milestones.map((m, idx) => {
        const isLast = idx === milestones.length - 1;
        return (
          <div key={m.step} className="relative flex items-start gap-3 text-xs">
            {!isLast && (
              <div
                aria-hidden="true"
                className={`absolute left-[11px] top-6 h-[calc(100%-6px)] w-px ${
                  m.state === 'done'
                    ? 'bg-teal-400/70 dark:bg-teal-600/60'
                    : m.state === 'rejected'
                      ? 'bg-red-300 dark:bg-red-700/60'
                      : 'bg-[var(--ww-border)]'
                }`}
              />
            )}
            <div className="mt-0.5 shrink-0 rounded-full bg-[var(--ww-surface)]">
              {m.state === 'done' ? (
                <CheckCircle2 className="h-[22px] w-[22px] text-[#0D9488] dark:text-teal-400" />
              ) : m.state === 'rejected' ? (
                <XCircle className="h-[22px] w-[22px] text-red-600 dark:text-red-400" />
              ) : m.state === 'current' ? (
                <Clock className="h-[22px] w-[22px] text-amber-600 dark:text-amber-400" />
              ) : (
                <Circle className="h-[22px] w-[22px] text-slate-300 dark:text-slate-600" />
              )}
            </div>

            <div
              className={`flex-1 rounded-xl border px-3.5 py-2.5 ${
                m.state === 'done'
                  ? 'border-[var(--ww-border)] bg-[var(--ww-surface-elevated)]/65'
                  : m.state === 'rejected'
                    ? 'border-red-300/60 bg-red-500/10'
                    : m.state === 'current'
                      ? 'border-amber-300/60 bg-amber-500/10'
                      : 'border-dashed border-[var(--ww-border)] bg-[var(--ww-surface)]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold text-[var(--ww-text-secondary)]">
                    0{m.step}
                  </span>
                  <span
                    className={`font-semibold ${
                      m.state === 'pending'
                        ? 'text-[var(--ww-text-secondary)]'
                        : 'text-[var(--ww-text-primary)]'
                    }`}
                  >
                    {m.label}
                  </span>
                  {m.roleLabel && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${
                        m.state === 'done'
                          ? 'border-teal-500/35 bg-teal-500/10 text-teal-800 dark:text-teal-200'
                          : m.state === 'rejected'
                            ? 'border-red-500/35 bg-red-500/15 text-red-800 dark:text-red-300'
                            : m.state === 'current'
                              ? 'border-amber-500/35 bg-amber-500/15 text-amber-900 dark:text-amber-200'
                              : 'border-[var(--ww-border)] bg-[var(--ww-surface-elevated)] text-[var(--ww-text-secondary)]'
                      }`}
                    >
                      <ShieldCheck className="h-2.5 w-2.5" />
                      {m.actor ? `${m.actor} · ${m.roleLabel}` : m.roleLabel}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-[var(--ww-text-secondary)]">
                  {formatTs(m.timestamp)}
                </span>
              </div>
              <p
                className={`mt-1 text-[11px] leading-relaxed ${
                  m.state === 'pending'
                    ? 'text-[var(--ww-text-secondary)]/75'
                    : 'text-[var(--ww-text-secondary)]'
                }`}
              >
                {m.summary}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

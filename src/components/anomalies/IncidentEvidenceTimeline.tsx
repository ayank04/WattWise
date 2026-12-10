import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import type {
  Action,
  Anomaly,
  Schedule,
  ScheduleOverride,
  Verification,
} from '../../types/domain';

interface IncidentEvidenceTimelineProps {
  anomaly: Anomaly;
  matchingSchedules: Schedule[];
  matchingOverrides: ScheduleOverride[];
  linkedAction?: Action;
  linkedVerification?: Verification;
}

export const IncidentEvidenceTimeline: React.FC<IncidentEvidenceTimelineProps> = ({
  anomaly,
  matchingSchedules,
  matchingOverrides,
  linkedAction,
  linkedVerification,
}) => {
  const isReviewed = anomaly.reviewStatus !== 'Unreviewed';
  const hasDisposition = Boolean(linkedAction?.disposition);
  const isApproved =
    linkedAction?.status === 'Approved' ||
    linkedAction?.status === 'In Progress' ||
    linkedAction?.status === 'Completed' ||
    linkedAction?.status === 'Verified' ||
    linkedAction?.status === 'Closed';
  const isCompleted =
    linkedAction?.status === 'Completed' ||
    linkedAction?.status === 'Verified' ||
    linkedAction?.status === 'Closed';
  const isVerified = Boolean(linkedVerification);

  const stages = [
    {
      num: 1,
      label: 'Original Anomaly Detection',
      done: true,
      detail: `${anomaly.category} flagged at ${anomaly.detectionTimestamp.slice(11, 16)} IST (${anomaly.evidenceReadingIds.length} intervals).`,
    },
    {
      num: 2,
      label: 'Relevant Schedule Information',
      done: true,
      detail:
        matchingOverrides.length > 0
          ? `Approved override active: ${matchingOverrides[0].reason} (${matchingOverrides[0].start_time}–${matchingOverrides[0].end_time}).`
          : matchingSchedules.length > 0
            ? `${matchingSchedules.length} schedule record(s) on ${anomaly.detectionTimestamp.slice(0, 10)}; window state: ${anomaly.timetableState}.`
            : `No active schedule or override during ${anomaly.timeWindowStart.slice(11, 16)}–${anomaly.timeWindowEnd.slice(11, 16)} IST.`,
    },
    {
      num: 3,
      label: 'Reviewer Investigation',
      done: isReviewed,
      detail: isReviewed
        ? `Status: ${anomaly.reviewStatus}${anomaly.reviewedBy ? ` by ${anomaly.reviewedBy}` : ''}`
        : 'Awaiting human reviewer triage.',
    },
    {
      num: 4,
      label: 'Operator Decision (Disposition)',
      done: hasDisposition,
      detail: hasDisposition
        ? `${linkedAction?.disposition}: ${linkedAction?.dispositionReason}`
        : 'Pending disposition (Valid issue / Legitimate / False alert / More info).',
    },
    {
      num: 5,
      label: 'Approved Action',
      done: isApproved,
      detail: isApproved
        ? `Approved by ${linkedAction?.approvedBy ?? 'Action Approver'} · Owner: ${linkedAction?.owner}`
        : 'Awaiting Action Approver authorization (no auto-switching).',
    },
    {
      num: 6,
      label: 'Completion',
      done: isCompleted,
      detail: isCompleted
        ? `Completed ${linkedAction?.completedAt?.slice(0, 16).replace('T', ' ') ?? ''} IST`
        : 'Field check / corrective step pending completion.',
    },
    {
      num: 7,
      label: 'Verification (M&V)',
      done: isVerified,
      detail: isVerified
        ? `${linkedVerification?.id}: ${linkedVerification?.savingsKwh} kWh difference (SIMULATED)`
        : 'Counterfactual M&V verification not yet run.',
    },
  ];

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-2xs">
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
        7-Stage Incident Evidence Timeline
      </h3>
      <ol className="space-y-2.5">
        {stages.map((st) => (
          <li key={st.num} className="flex items-start gap-2.5 text-xs">
            {st.done ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
            ) : (
              <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[10px] font-semibold text-slate-400">
                  0{st.num}
                </span>
                <span
                  className={`font-semibold ${st.done ? 'text-slate-900' : 'text-slate-500'}`}
                >
                  {st.label}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-slate-600 leading-snug">{st.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
};

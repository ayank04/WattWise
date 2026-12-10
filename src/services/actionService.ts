import type {
  Action,
  ActionDisposition,
  ActionStatus,
  Anomaly,
  AuditEvent,
  UserRole,
  WorkflowStage,
} from '../types/domain';
import { formatIstIso } from '../data/seedGenerator';

export interface RolePermissions {
  canViewDashboards: boolean;
  canReviewAnomalies: boolean;
  canCreateActions: boolean;
  canApproveActions: boolean;
  canCompleteActions: boolean;
  canRunVerification: boolean;
  canEditConfig: boolean;
  canManageRoles: boolean;
}

export function getRolePermissions(role: UserRole): RolePermissions {
  switch (role) {
    case 'Viewer':
      return {
        canViewDashboards: true,
        canReviewAnomalies: false,
        canCreateActions: false,
        canApproveActions: false,
        canCompleteActions: false,
        canRunVerification: false,
        canEditConfig: false,
        canManageRoles: false,
      };
    case 'Reviewer':
      return {
        canViewDashboards: true,
        canReviewAnomalies: true,
        canCreateActions: true,
        canApproveActions: false,
        canCompleteActions: true,
        canRunVerification: false,
        canEditConfig: false,
        canManageRoles: false,
      };
    case 'Action Approver':
      return {
        canViewDashboards: true,
        canReviewAnomalies: true,
        canCreateActions: true,
        canApproveActions: true,
        canCompleteActions: true,
        canRunVerification: true,
        canEditConfig: false,
        canManageRoles: false,
      };
    case 'Administrator':
      return {
        canViewDashboards: true,
        canReviewAnomalies: true,
        canCreateActions: true,
        canApproveActions: true,
        canCompleteActions: true,
        canRunVerification: true,
        canEditConfig: true,
        canManageRoles: true,
      };
  }
}

export const RECOMMENDED_CORRECTIVE_ACTIONS = [
  'Enforce 20:30 security sweep checklist and post-class breaker isolation check',
  'Inspect AHU timer schedule and verify damper manual override switch position',
  'Stagger high-draw laboratory equipment startup windows to prevent peak demand spike',
  'Verify occupancy & update timetable special-session / override log',
  'Audit shared feeder sub-circuits and post energy shutdown signage',
  'Inspect ESP32 gateway RS485 bus & Modbus polling health (telemetry gap)',
];

export type ActionWorkspaceQueue =
  | 'Pending review'
  | 'Awaiting approval'
  | 'Assigned'
  | 'In progress'
  | 'Completed'
  | 'Awaiting verification'
  | 'Closed';

export const ACTION_WORKSPACE_QUEUES: ActionWorkspaceQueue[] = [
  'Pending review',
  'Awaiting approval',
  'Assigned',
  'In progress',
  'Completed',
  'Awaiting verification',
  'Closed',
];

export function getActionQueueBucket(status: ActionStatus): ActionWorkspaceQueue {
  switch (status) {
    case 'Pending Review':
      return 'Pending review';
    case 'Awaiting Approval':
      return 'Awaiting approval';
    case 'Assigned':
    case 'Approved':
      return 'Assigned';
    case 'In Progress':
      return 'In progress';
    case 'Completed':
      return 'Completed';
    case 'Awaiting Verification':
    case 'Verified':
      return 'Awaiting verification';
    case 'Closed':
    case 'Rejected':
      return 'Closed';
  }
}

export function isActionOverdue(action: Action, simulatedNowIso: string): boolean {
  if (
    action.status === 'Verified' ||
    action.status === 'Closed' ||
    action.status === 'Rejected'
  ) {
    return false;
  }
  const todayStr = simulatedNowIso.slice(0, 10);
  return Boolean(action.dueDate) && action.dueDate < todayStr;
}

const ALLOWED_TRANSITIONS: Record<ActionStatus, ActionStatus[]> = {
  'Pending Review': ['Awaiting Approval', 'Rejected'],
  'Awaiting Approval': ['Assigned', 'Approved', 'Rejected'],
  Approved: ['In Progress', 'Rejected'],
  Assigned: ['In Progress', 'Rejected'],
  'In Progress': ['Completed', 'Rejected'],
  Completed: ['Awaiting Verification', 'Verified', 'Closed'],
  'Awaiting Verification': ['Verified', 'Closed'],
  Verified: ['Closed'],
  Rejected: ['Closed'],
  Closed: [],
};

export function validateActionTransition(
  action: Action,
  targetStatus: ActionStatus,
  permissions: RolePermissions
): { allowed: boolean; reason?: string } {
  if (action.status === targetStatus) {
    return { allowed: false, reason: `Action is already in "${targetStatus}" state.` };
  }

  const nextAllowed = ALLOWED_TRANSITIONS[action.status] ?? [];
  if (!nextAllowed.includes(targetStatus)) {
    if (targetStatus === 'Completed') {
      return {
        allowed: false,
        reason:
          'Accountability lock: Action must be Approved, Assigned, and Started (In Progress) before completion can be recorded.',
      };
    }
    return {
      allowed: false,
      reason: `Cannot jump from "${action.status}" directly to "${targetStatus}". Follow sequential HITL workflow transitions.`,
    };
  }

  if (targetStatus === 'Awaiting Approval' && !permissions.canReviewAnomalies && !permissions.canCreateActions) {
    return {
      allowed: false,
      reason: 'Requires Reviewer, Action Approver, or Administrator role.',
    };
  }
  if (
    (targetStatus === 'Assigned' ||
      targetStatus === 'Approved' ||
      targetStatus === 'Rejected' ||
      targetStatus === 'Closed') &&
    !permissions.canApproveActions
  ) {
    return {
      allowed: false,
      reason: 'Requires Action Approver or Administrator role.',
    };
  }
  if (
    (targetStatus === 'In Progress' || targetStatus === 'Completed') &&
    !permissions.canCompleteActions
  ) {
    return {
      allowed: false,
      reason: 'Requires Reviewer, Action Approver, or Administrator role to execute field work.',
    };
  }
  if (
    targetStatus === 'Awaiting Verification' &&
    !permissions.canCompleteActions &&
    !permissions.canRunVerification
  ) {
    return {
      allowed: false,
      reason: 'Requires operational or M&V permission to initiate verification.',
    };
  }
  if (targetStatus === 'Verified' && !permissions.canRunVerification) {
    return {
      allowed: false,
      reason: 'Requires Action Approver or Administrator role for counterfactual M&V.',
    };
  }

  return { allowed: true };
}

export function createActionFromAnomaly(params: {
  anomaly: Anomaly;
  disposition: ActionDisposition;
  dispositionReason: string;
  recommendedAction: string;
  owner: string;
  actorName: string;
  actorRole: UserRole;
  notes: string;
  dueDate?: string;
  nowIso?: string;
}): Action {
  const now = params.nowIso ?? formatIstIso(Date.now());
  const isPendingReview = params.disposition === 'Needs more information';
  const status: ActionStatus = isPendingReview ? 'Pending Review' : 'Awaiting Approval';
  const stage: WorkflowStage = isPendingReview ? 'Human review' : 'Action approval';
  const id = `ACT-WW-${Math.floor(100 + Math.random() * 899)}`;

  const baseMs = Date.parse(now);
  const defaultDue = Number.isNaN(baseMs)
    ? now.slice(0, 10)
    : formatIstIso(baseMs + 2 * 86_400_000).slice(0, 10);

  return {
    id,
    anomalyId: params.anomaly.id,
    buildingId: params.anomaly.buildingId,
    buildingName: params.anomaly.buildingName,
    circuitId: params.anomaly.circuitId,
    circuitName: params.anomaly.circuitName,
    stage,
    priority: params.anomaly.severity,
    disposition: params.disposition,
    dispositionReason: params.dispositionReason,
    recommendedAction: params.recommendedAction,
    owner: params.owner,
    status,
    reviewerName: params.actorName,
    reviewedAt: params.anomaly.reviewedAt ?? now,
    createdAt: now,
    updatedAt: now,
    dueDate: params.dueDate ?? defaultDue,
    notes: params.notes,
    history: [
      {
        timestamp: params.anomaly.detectionTimestamp,
        stage: 'Alert created',
        actor: 'WattWise Rules Engine',
        role: 'Reviewer',
        summary: `Alert generated: ${params.anomaly.category} (${params.anomaly.observedDemandKw} kW vs ${params.anomaly.expectedBaselineKw} kW).`,
      },
      {
        timestamp: params.anomaly.reviewedAt ?? now,
        stage: 'Human review',
        actor: params.actorName,
        role: params.actorRole,
        summary: `Reviewer assigned & alert accepted under triage (${params.disposition}).`,
      },
      {
        timestamp: now,
        stage: 'Disposition',
        actor: params.actorName,
        role: params.actorRole,
        summary: `Corrective action proposed: "${params.recommendedAction}" · Owner: ${params.owner}.`,
      },
    ],
    dataStatus: 'SIMULATED',
  };
}

export function buildAuditEvent(
  actor: string,
  role: UserRole,
  entityType: AuditEvent['entityType'],
  entityId: string,
  action: string,
  details: string,
  timestamp?: string
): AuditEvent {
  return {
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    timestamp: timestamp ?? formatIstIso(Date.now()),
    actor,
    role,
    entityType,
    entityId,
    action,
    details,
  };
}

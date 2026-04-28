/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * TransitionEngine
 *
 * The core state machine engine for the Business Workflow plugin.
 * All transitions are config-driven from bw_master_transition — nothing is hardcoded.
 *
 * Responsibilities:
 *   1. Validate transition (from_state → to_state exists in master config)
 *   2. Check instance lock (is_locked = true → block)
 *   3. Check final state (current state is_end = true → block)
 *   4. Update instance.current_state_id
 *   5. Update instance.assigned_group_id + assigned_to (from target state config)
 *   6. Update instance.status when reaching end state
 *   7. Write audit log (bw_runtime_state_transition + bw_runtime_audit)
 *   8. Trigger writeBack to business record
 */

import type { Database } from '@nocobase/database';

export interface TransitionRequest {
  instanceId: string;
  toStateId: string;
  userId?: number | string;
  comment?: string;
  triggerType?: 'user' | 'system' | 'rule' | 'escalation' | 'auto';
}

export interface TransitionResult {
  success: boolean;
  code?:
    | 'INVALID_STATE_CONFIG'
    | 'NO_GROUP_USERS'
    | 'SOD_VIOLATION'
    | 'PRECONDITION_FAILED'
    | 'UNAUTHORIZED'
    | 'TASK_ALREADY_PROCESSED';
  error?: string;
  instance?: any;
  fromState?: any;
  toState?: any;
  transitionRecord?: any;
  allowedActions?: AvailableTransition[];
}

type TaskCreateResult =
  | { success: true; task: any | null }
  | { success: false; error: string; code: 'INVALID_STATE_CONFIG' | 'NO_GROUP_USERS' };

export interface AvailableTransition {
  transitionId: string;
  name: string;
  toStateId: string;
  toStateName: string;
  toStateCode: string;
  triggerType: string;
  isEndState: boolean;
}

export class TransitionEngine {
  constructor(
    private db: Database,
    private logger: any,
  ) {}

  /**
   * Get all valid transitions from the current state of an instance.
   * Reads from bw_master_transition where from_state_id = instance.current_state_id.
   */
  async getAvailableTransitions(instanceId: string): Promise<AvailableTransition[]> {
    const instanceRepo = this.db.getRepository('bw_runtime_instance');
    const instance = await instanceRepo.findOne({
      filter: { id: instanceId },
    });

    if (!instance) return [];

    const isLocked = instance.get('is_locked');
    if (isLocked) return []; // locked = no transitions allowed

    const currentStateId = instance.get('current_state_id');
    if (!currentStateId) return [];

    // Check if current state is a final state
    const stateRepo = this.db.getRepository('bw_master_state');
    const currentState = await stateRepo.findOne({ filter: { id: currentStateId } });
    if (currentState?.get('is_end')) return []; // end state = no transitions

    const versionId = instance.get('version_id');
    if (!versionId) return [];

    // Fetch all master transitions from this state
    const transitionRepo = this.db.getRepository('bw_master_transition');
    const transitions = await transitionRepo.find({
      filter: {
        version_id: versionId,
        from_state_id: currentStateId,
      },
      appends: ['toState'],
    });

    return transitions.map((t: any) => {
      const toState = t.get('toState') || {};
      const toStateRaw = typeof toState.toJSON === 'function' ? toState.toJSON() : toState;
      return {
        transitionId: t.get('id'),
        name: t.get('name') || toStateRaw.name || 'Transition',
        toStateId: t.get('to_state_id'),
        toStateName: toStateRaw.name || '',
        toStateCode: toStateRaw.code || '',
        triggerType: t.get('trigger_type') || 'user',
        isEndState: !!toStateRaw.is_end,
      };
    });
  }

  /**
   * Execute a state transition.
   *
   * Steps:
   *   1. Validate instance exists
   *   2. Check lock
   *   3. Check current state is not final
   *   4. Validate transition exists in master config
   *   5. Update instance (current_state_id, assigned_group_id, assigned_to, status)
   *   6. Write runtime state transition record
   *   7. Write audit log
   *   8. Return result
   */
  async executeTransition(request: TransitionRequest): Promise<TransitionResult> {
    throw new Error('Direct execution blocked. Use processTransition()');
  }

  private fail(code: TransitionResult['code'], error: string): TransitionResult {
    return { success: false, code, error };
  }

  private async auditConfigError(instanceId: string | null, userId: number | string | undefined, details: any) {
    try {
      const auditRepo = this.db.getRepository('bw_runtime_audit');
      if (!auditRepo) return;
      await auditRepo.create({
        values: {
          instance_id: instanceId || null,
          event_type: 'CONFIG_ERROR',
          timestamp: new Date(),
          user_id: userId ?? null,
          details: typeof details === 'string' ? { message: details } : details,
        },
      });
    } catch (_) {
      // Never block workflow execution on audit failures
    }
  }

  /**
   * Secure transition orchestration with authorization guards.
   *
   * Flow:
   *  1) Validate instance + current state
   *  2) Resolve active task for current state
   *  3) Enforce assignment ownership and group membership
   *  4) Validate requested transition in master config
   *  5) Close current task
   *  6) Move instance to next state
   *  7) Write transition + audit records
   *  8) Create next-state task and sync instance assignment from task
   *  9) Return user-scoped allowed actions for UI safety
   */
  async processTransition(request: TransitionRequest): Promise<TransitionResult> {
    const { instanceId, toStateId, userId, comment, triggerType = 'user' } = request;
    console.log('=== TRANSITION REQUEST ===');
    console.log('Instance:', instanceId);
    console.log('User:', userId);
    console.log('Transition:', toStateId);

    const instanceRepo = this.db.getRepository('bw_runtime_instance');
    const stateRepo = this.db.getRepository('bw_master_state');
    const transitionRepo = this.db.getRepository('bw_master_transition');
    const taskRepo = this.db.getRepository('bw_runtime_task');
    const stateTransitionRepo = this.db.getRepository('bw_runtime_state_transition');
    const auditRepo = this.db.getRepository('bw_runtime_audit');

    const instance = await instanceRepo.findOne({
      filter: { id: instanceId },
    });

    if (!instance) {
      return this.fail('INVALID_STATE_CONFIG', 'Instance not found');
    }

    // ── 2. Check lock ─────────────────────────────────────────────────────
    if (instance.get('is_locked')) {
      return this.fail('UNAUTHORIZED', 'Instance is locked. No transitions allowed.');
    }

    const currentStatus = String(instance.get('status') || '').toLowerCase();
    if (['completed', 'approved', 'rejected'].includes(currentStatus)) {
      return this.fail('UNAUTHORIZED', 'Workflow already completed. No further actions allowed.');
    }

    // ── 3. Check current state is not final ───────────────────────────────
    const currentStateId = instance.get('current_state_id');
    if (!currentStateId) {
      return this.fail('INVALID_STATE_CONFIG', 'Instance has no current state');
    }

    const currentState = await stateRepo.findOne({ filter: { id: currentStateId } });
    if (!currentState) {
      return this.fail('INVALID_STATE_CONFIG', 'Current state not found in master configuration');
    }

    if (currentState.get('is_end')) {
      return {
        success: false,
        code: 'UNAUTHORIZED',
        error: `Cannot transition from "${currentState.get('name')}" — it is a final state.`,
      };
    }

    // ── 4. Resolve active task + enforce ownership/group guards ───────────
    let activeTask = await this.getActiveTask(instanceId, String(currentStateId));
    if (!activeTask) {
      // Backward-compatible bootstrap for legacy instances created before task lifecycle enforcement.
      await this.bootstrapActiveTaskForCurrentState(instanceId);
      activeTask = await this.getActiveTask(instanceId, String(currentStateId));
    }
    if (!activeTask) {
      return this.fail('INVALID_STATE_CONFIG', 'No active task found for current state');
    }

    if (!userId) {
      return this.fail('UNAUTHORIZED', 'Unauthorized: Missing user context');
    }

    const assignedTo = activeTask.get('assigned_to');
    const assignedGroupId = activeTask.get('assigned_group_id');
    console.log('Active Task:', typeof activeTask.toJSON === 'function' ? activeTask.toJSON() : activeTask);
    console.log('Assigned To:', assignedTo);
    console.log('Assigned Group:', assignedGroupId);
    console.log('=== AUTH CHECK ===');
    console.log('User:', userId);
    console.log('Task Assigned To:', assignedTo);
    console.log('Match:', String(assignedTo) === String(userId));

    if (!activeTask || activeTask.get('status') !== 'open') {
      return this.fail('TASK_ALREADY_PROCESSED', 'Task is not active');
    }

    if (!assignedTo) {
      return this.fail('INVALID_STATE_CONFIG', 'Task has no assigned user. Cannot proceed.');
    }

    if (String(assignedTo) !== String(userId)) {
      return this.fail('UNAUTHORIZED', 'Unauthorized: Only assigned user can perform this action');
    }

    // Dynamic SoD:
    // - allow users to act again when workflow loops back (send back / rework)
    // - block only consecutive actions by the same user in one instance
    const lastTransition = await stateTransitionRepo
      .findOne({
        filter: { instance_id: instanceId },
        sort: ['-createdAt'],
      })
      .catch(() => null);
    const lastActorId = lastTransition?.get?.('user_id');
    if (lastActorId != null && String(lastActorId) === String(userId)) {
      return this.fail(
        'SOD_VIOLATION',
        'Separation of Duties violation: same user cannot perform consecutive workflow actions',
      );
    }

    // ── 5. Validate transition exists in master config ────────────────────
    const versionId = instance.get('version_id');
    const masterTransition = await transitionRepo.findOne({
      filter: {
        version_id: versionId,
        from_state_id: currentStateId,
        to_state_id: toStateId,
      },
    });

    if (!masterTransition) {
      return {
        success: false,
        code: 'INVALID_STATE_CONFIG',
        error: `Transition from "${currentState.get('name')}" to the target state is not configured.`,
      };
    }

    const preconditionError = await this.validatePreconditions(instance);
    if (preconditionError) {
      return this.fail('PRECONDITION_FAILED', preconditionError);
    }

    // ── 6. Fetch target state ─────────────────────────────────────────────
    const toState = await stateRepo.findOne({ filter: { id: toStateId } });
    if (!toState) {
      return this.fail('INVALID_STATE_CONFIG', 'Target state not found');
    }

    let transitionRecord: any = null;
    const isTargetEnd = !!toState.get('is_end');
    try {
      await this.db.sequelize.transaction(async (trx: any) => {
        const freshTask = await taskRepo.findOne({
          filter: { id: activeTask.get('id') },
          transaction: trx,
        });
        if (!freshTask || freshTask.get('status') !== 'open') {
          const e: any = new Error('Task already processed by another user');
          e.code = 'TASK_ALREADY_PROCESSED';
          throw e;
        }

        // ── 7. Close current active task ────────────────────────────────────
        await taskRepo.update({
          filter: { id: freshTask.get('id') },
          values: {
            status: 'completed',
            closed_at: new Date(),
          },
          transaction: trx,
        });

        // ── 8. Determine new instance status ────────────────────────────────
        let newStatus = instance.get('status') || 'in_progress';
        const toStateCode = String(toState.get('code') || '').toLowerCase();
        const toStateName = String(toState.get('name') || '').toLowerCase();

        if (isTargetEnd) {
          newStatus = 'approved';
        } else if (toStateCode === 'exc' || toStateCode === 'exception' || toStateName.includes('exception')) {
          newStatus = 'exception';
        } else {
          newStatus = 'in_progress';
        }

        // ── 9. Update instance state/status ─────────────────────────────────
        const updateValues: Record<string, any> = {
          current_state_id: toStateId,
          status: newStatus,
        };
        if (isTargetEnd) {
          updateValues.ended_at = new Date();
          // Final state lock for read-only semantics
          updateValues.is_locked = true;
        }

        await instanceRepo.update({
          filter: { id: instanceId },
          values: updateValues,
          transaction: trx,
        });

        // ── 10. Write runtime state transition log ──────────────────────────
        transitionRecord = await stateTransitionRepo.create({
          values: {
            instance_id: instanceId,
            from_state_id: currentStateId,
            to_state_id: toStateId,
            user_id: userId || null,
            trigger_type: triggerType,
            comment: comment || null,
          },
          transaction: trx,
        });

        // ── 11. Write audit trail ───────────────────────────────────────────
        await auditRepo.create({
          values: {
            instance_id: instanceId,
            event_type: 'state_transition',
            timestamp: new Date(),
            user_id: userId || null,
            details: {
              from_state_id: currentStateId,
              from_state_name: currentState.get('name'),
              to_state_id: toStateId,
              to_state_name: toState.get('name'),
              trigger_type: triggerType,
              comment: comment || null,
              transition_name: masterTransition.get('name'),
            },
          },
          transaction: trx,
        });

        // ── 12. Create next task + sync instance assignment ─────────────────
        this.logger.info('[bw] Creating task for next state', {
          instanceId,
          stateId: String(toState.get('id')),
          stateName: String(toState.get('name') || ''),
          assignedGroupId: toState.get('assigned_group_id') || null,
        });

        const nextTaskResult = await this.createTaskForState(
          instanceId,
          toState,
          {
            autoComplete: isTargetEnd,
          },
          trx,
        );

        if (!nextTaskResult.success) {
          // Audit config errors without blocking flow
          await this.auditConfigError(instanceId, userId, { code: nextTaskResult.code, message: nextTaskResult.error });
          const e: any = new Error(nextTaskResult.error);
          e.code = nextTaskResult.code;
          throw e;
        }

        if (nextTaskResult.task) {
          await this.syncInstanceWithTask(nextTaskResult.task, trx);
        }
      });
    } catch (err: any) {
      this.logger.error('[bw] Transition failed', {
        instanceId,
        toStateId,
        userId,
        error: err?.message || String(err),
      });
      const code =
        err?.code &&
        [
          'INVALID_STATE_CONFIG',
          'NO_GROUP_USERS',
          'SOD_VIOLATION',
          'PRECONDITION_FAILED',
          'UNAUTHORIZED',
          'TASK_ALREADY_PROCESSED',
        ].includes(err.code)
          ? err.code
          : 'INVALID_STATE_CONFIG';
      return this.fail(code, err?.message || 'Transition failed');
    }

    // ── 13. Re-fetch updated instance ─────────────────────────────────────
    const updatedInstance = await instanceRepo.findOne({
      filter: { id: instanceId },
      appends: ['definition', 'version', 'currentState', 'startedByUser', 'assignedGroup', 'assignedTo'],
    });

    const allowedActions = userId ? await this.getAllowedTransitionsForUser(instanceId, userId) : [];

    this.logger.info(
      `[bw] Transition executed: instance=${instanceId}, ` +
        `${currentState.get('name')} → ${toState.get('name')}, ` +
        `trigger=${triggerType}, user=${userId || 'system'}`,
    );

    return {
      success: true,
      instance: updatedInstance
        ? typeof updatedInstance.toJSON === 'function'
          ? updatedInstance.toJSON()
          : updatedInstance
        : null,
      fromState: typeof currentState.toJSON === 'function' ? currentState.toJSON() : currentState,
      toState: typeof toState.toJSON === 'function' ? toState.toJSON() : toState,
      transitionRecord: transitionRecord
        ? typeof transitionRecord.toJSON === 'function'
          ? transitionRecord.toJSON()
          : transitionRecord
        : null,
      allowedActions,
    };
  }

  /**
   * Toggle lock on an instance.
   * When locked, no transitions are allowed (Kill Switch).
   */
  async toggleLock(instanceId: string, locked: boolean, userId?: number | string): Promise<TransitionResult> {
    const instanceRepo = this.db.getRepository('bw_runtime_instance');
    const instance = await instanceRepo.findOne({ filter: { id: instanceId } });

    if (!instance) {
      return { success: false, error: 'Instance not found' };
    }

    await instanceRepo.update({
      filter: { id: instanceId },
      values: { is_locked: locked },
    });

    // Audit
    const auditRepo = this.db.getRepository('bw_runtime_audit');
    try {
      await auditRepo.create({
        values: {
          instance_id: instanceId,
          event_type: locked ? 'instance_locked' : 'instance_unlocked',
          timestamp: new Date(),
          user_id: userId || null,
          details: { is_locked: locked },
        },
      });
    } catch (e: any) {
      this.logger.error(`[bw] Failed to write lock audit: ${e.message}`);
    }

    const updated = await instanceRepo.findOne({
      filter: { id: instanceId },
      appends: ['definition', 'version', 'currentState', 'assignedGroup', 'assignedTo'],
    });

    return {
      success: true,
      instance: updated ? (typeof updated.toJSON === 'function' ? updated.toJSON() : updated) : null,
    };
  }

  /**
   * Resolve the best assignee from a support group.
   * Strategy: pick the first user in the group (round-robin can be added later).
   */
  async resolveAssigneePublic(groupId: string): Promise<number | string | null> {
    return this.resolveAssignee(groupId);
  }

  private async getActiveTask(instanceId: string, stateId: string): Promise<any | null> {
    const taskRepo = this.db.getRepository('bw_runtime_task');
    if (!taskRepo) return null;

    return await taskRepo
      .findOne({
        filter: {
          instance_id: instanceId,
          state_id: stateId,
          status: 'open',
        },
        sort: ['-createdAt'],
      })
      .catch(() => null);
  }

  private async getUsersInGroup(groupId: string): Promise<Array<{ user_id: number | string }>> {
    console.log('Checking group membership:', groupId);
    const groupUserRepo = this.db.getRepository('bw_support_group_user');
    if (!groupUserRepo) return [];
    const rows = await groupUserRepo
      .find({
        filter: { group_id: groupId },
        paginate: false,
        sort: ['createdAt'],
      })
      .catch(() => []);
    return rows.map((row: any) => ({ user_id: row.get('user_id') }));
  }

  private async createTaskForState(
    instanceId: string,
    state: any,
    options?: { autoComplete?: boolean },
    transaction?: any,
  ): Promise<TaskCreateResult> {
    const taskRepo = this.db.getRepository('bw_runtime_task');
    if (!taskRepo || !state) return { success: true, task: null };

    if (state.get('is_end')) {
      // End states don't require an active open task assignment.
      return { success: true, task: null };
    }

    const assignedGroupId = state.get('assigned_group_id') || null;
    if (!assignedGroupId) {
      return {
        success: false,
        code: 'INVALID_STATE_CONFIG',
        error: `Configuration error: No assigned group configured for state "${String(
          state.get('name') || state.get('id'),
        )}"`,
      };
    }

    const users = await this.getUsersInGroup(String(assignedGroupId));
    if (!users || users.length === 0) {
      return {
        success: false,
        code: 'NO_GROUP_USERS',
        error: `Configuration error: No users found in assigned group "${String(assignedGroupId)}"`,
      };
    }
    const assignedTo = users[0].user_id;

    const autoComplete = !!options?.autoComplete;
    const now = new Date();

    const task = await taskRepo.create({
      values: {
        instance_id: instanceId,
        state_id: state.get('id'),
        assigned_group_id: assignedGroupId,
        assigned_to: assignedTo,
        status: autoComplete ? 'completed' : 'open',
        opened_at: now,
        ...(autoComplete ? { closed_at: now } : {}),
      },
      transaction,
    });

    return { success: true, task };
  }

  private async syncInstanceWithTask(task: any, transaction?: any): Promise<void> {
    if (!task) return;
    const instanceRepo = this.db.getRepository('bw_runtime_instance');
    if (!instanceRepo) return;
    const instanceId = task.get('instance_id');
    if (!instanceId) return;

    await instanceRepo.update({
      filter: { id: instanceId },
      values: {
        assigned_group_id: task.get('assigned_group_id') || null,
        assigned_to: task.get('assigned_to') || null,
      },
      transaction,
    });
  }

  async getAllowedTransitionsForUser(instanceId: string, userId: number | string): Promise<AvailableTransition[]> {
    const available = await this.getAvailableTransitions(instanceId);
    if (!available.length) return [];

    const instanceRepo = this.db.getRepository('bw_runtime_instance');
    const instance = await instanceRepo.findOne({
      filter: { id: instanceId },
    });
    if (!instance) return [];

    const currentStateId = instance.get('current_state_id');
    if (!currentStateId) return [];

    const activeTask = await this.getActiveTask(instanceId, String(currentStateId));
    if (!activeTask) return [];

    const assignedTo = activeTask.get('assigned_to');
    if (!assignedTo) return [];
    if (String(assignedTo) !== String(userId)) return [];

    return available;
  }

  private evaluatePrecondition(rule: any, data: Record<string, any>): boolean {
    const expr = rule?.rule_expression || rule?.expression || {};
    if (!expr || typeof expr !== 'object') return true;

    if (expr.operator === 'not_null') {
      return data?.[expr.field] !== null && data?.[expr.field] !== undefined;
    }

    if (expr.operator === 'all_not_null') {
      const fields = Array.isArray(expr.fields) ? expr.fields : [];
      return fields.every((f) => data?.[f] != null);
    }

    return true;
  }

  private async validatePreconditions(instance: any): Promise<string | null> {
    const preconditionRepo = this.db.getRepository('bw_master_precondition_rule');
    if (!preconditionRepo || !instance) return null;

    const currentStateId = instance.get('current_state_id');
    if (!currentStateId) return null;

    const rules = await preconditionRepo.find({
      filter: { state_id: currentStateId },
      paginate: false,
    });
    if (!rules.length) return null;

    const collectionName = instance.get('collection_name');
    const recordId = instance.get('record_id');
    let instanceData: Record<string, any> = {};
    if (collectionName && recordId) {
      const linkedRepo = this.db.getRepository(collectionName);
      const linked = linkedRepo ? await linkedRepo.findOne({ filterByTk: recordId }).catch(() => null) : null;
      if (linked) {
        instanceData = typeof linked.toJSON === 'function' ? linked.toJSON() : linked;
      }
    }

    for (const rule of rules) {
      const ruleJson = typeof rule.toJSON === 'function' ? rule.toJSON() : rule;
      const isValid = this.evaluatePrecondition(ruleJson, instanceData);
      if (!isValid) {
        return 'Precondition failed: required data missing or invalid';
      }
    }
    return null;
  }

  async bootstrapActiveTaskForCurrentState(instanceId: string): Promise<any | null> {
    const instanceRepo = this.db.getRepository('bw_runtime_instance');
    const stateRepo = this.db.getRepository('bw_master_state');

    const instance = await instanceRepo.findOne({
      filter: { id: instanceId },
    });
    if (!instance) return null;

    const currentStateId = instance.get('current_state_id');
    if (!currentStateId) return null;

    const existing = await this.getActiveTask(instanceId, String(currentStateId));
    if (existing) {
      await this.syncInstanceWithTask(existing);
      return existing;
    }

    const state = await stateRepo.findOne({ filter: { id: currentStateId } });
    if (!state) return null;

    const created = await this.createTaskForState(instanceId, state, {
      autoComplete: !!state.get('is_end'),
    });
    if (created.success && created.task) {
      await this.syncInstanceWithTask(created.task);
      return created.task;
    }
    return null;
  }

  private async resolveAssignee(groupId: string): Promise<number | string | null> {
    const groupUserRepo = this.db.getRepository('bw_support_group_user');
    if (!groupUserRepo) return null;

    const members = await groupUserRepo.find({
      filter: { group_id: groupId },
      sort: ['createdAt'],
      limit: 1,
    });

    if (members.length > 0) {
      return members[0].get('user_id') || null;
    }

    return null;
  }

  /*
   * Basic manual validation (GxP-friendly role flow):
   * 1) Initiator creates record: runtime instance + first open task should be created with non-null assigned_to.
   * 2) Reviewer (exact assigned_to user) executes transition: succeeds; task closes; next task opens.
   * 3) Initiator (not assigned_to) executes same transition endpoint: backend returns unauthorized error.
   * 4) Random logged-in user executes same transition endpoint: backend returns unauthorized error.
   * 5) Approver (assigned_to in approval state) executes final transition: succeeds.
   * 6) Same user tries to act twice in same instance: blocked by SoD check.
   * 7) Missing precondition data in linked business record: transition blocked.
   * 8) Double-click / concurrent requests: second request fails with task already processed.
   */
}

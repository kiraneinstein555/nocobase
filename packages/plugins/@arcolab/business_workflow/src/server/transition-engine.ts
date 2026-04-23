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
  error?: string;
  instance?: any;
  fromState?: any;
  toState?: any;
  transitionRecord?: any;
}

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
    const { instanceId, toStateId, userId, comment, triggerType = 'user' } = request;

    // ── 1. Fetch instance ─────────────────────────────────────────────────
    const instanceRepo = this.db.getRepository('bw_runtime_instance');
    const instance = await instanceRepo.findOne({
      filter: { id: instanceId },
    });

    if (!instance) {
      return { success: false, error: 'Instance not found' };
    }

    // ── 2. Check lock ─────────────────────────────────────────────────────
    if (instance.get('is_locked')) {
      return { success: false, error: 'Instance is locked. No transitions allowed.' };
    }

    // ── 3. Check current state is not final ───────────────────────────────
    const currentStateId = instance.get('current_state_id');
    if (!currentStateId) {
      return { success: false, error: 'Instance has no current state' };
    }

    const stateRepo = this.db.getRepository('bw_master_state');
    const currentState = await stateRepo.findOne({ filter: { id: currentStateId } });
    if (!currentState) {
      return { success: false, error: 'Current state not found in master configuration' };
    }

    if (currentState.get('is_end')) {
      return {
        success: false,
        error: `Cannot transition from "${currentState.get('name')}" — it is a final state.`,
      };
    }

    // ── 4. Validate transition exists in master config ────────────────────
    const versionId = instance.get('version_id');
    const transitionRepo = this.db.getRepository('bw_master_transition');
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
        error: `Transition from "${currentState.get('name')}" to the target state is not configured.`,
      };
    }

    // ── 5. Fetch target state ─────────────────────────────────────────────
    const toState = await stateRepo.findOne({ filter: { id: toStateId } });
    if (!toState) {
      return { success: false, error: 'Target state not found' };
    }

    // ── 6. Resolve assignment for target state ────────────────────────────
    const assignedGroupId = toState.get('assigned_group_id') || null;
    let assignedTo: number | string | null = null;

    if (assignedGroupId) {
      assignedTo = await this.resolveAssignee(assignedGroupId);
    }

    // ── 7. Determine new instance status ──────────────────────────────────
    let newStatus = instance.get('status') || 'in_progress';
    const isTargetEnd = toState.get('is_end');
    const toStateCode = (toState.get('code') || '').toLowerCase();
    const toStateName = (toState.get('name') || '').toLowerCase();

    if (isTargetEnd) {
      // Reaching an end state = approved/closed
      newStatus = 'approved';
    } else if (toStateCode === 'exc' || toStateCode === 'exception' || toStateName.includes('exception')) {
      newStatus = 'exception';
    } else {
      newStatus = 'in_progress';
    }

    // ── 8. Update instance ────────────────────────────────────────────────
    const updateValues: Record<string, any> = {
      current_state_id: toStateId,
      assigned_group_id: assignedGroupId,
      assigned_to: assignedTo,
      status: newStatus,
    };

    if (isTargetEnd) {
      updateValues.ended_at = new Date();
    }

    await instanceRepo.update({
      filter: { id: instanceId },
      values: updateValues,
    });

    // ── 9. Write runtime state transition log ─────────────────────────────
    const stateTransitionRepo = this.db.getRepository('bw_runtime_state_transition');
    let transitionRecord: any = null;
    try {
      transitionRecord = await stateTransitionRepo.create({
        values: {
          instance_id: instanceId,
          from_state_id: currentStateId,
          to_state_id: toStateId,
          user_id: userId || null,
          trigger_type: triggerType,
          comment: comment || null,
        },
      });
    } catch (e: any) {
      this.logger.error(`[bw] Failed to write state transition log: ${e.message}`);
    }

    // ── 10. Write audit trail ─────────────────────────────────────────────
    const auditRepo = this.db.getRepository('bw_runtime_audit');
    try {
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
      });
    } catch (e: any) {
      this.logger.error(`[bw] Failed to write audit log: ${e.message}`);
    }

    // ── 11. Re-fetch updated instance ─────────────────────────────────────
    const updatedInstance = await instanceRepo.findOne({
      filter: { id: instanceId },
      appends: ['definition', 'version', 'currentState', 'startedByUser', 'assignedGroup', 'assignedTo'],
    });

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
}

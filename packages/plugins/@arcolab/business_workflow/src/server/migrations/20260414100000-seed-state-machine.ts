/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * Migration: Seed complete state machine for Simple Approval Workflow
 *
 * Adds missing states (Approver, Exception, Closed) and ALL transitions:
 *
 *   Forward:   Initiator → Reviewer → Approver → Closed
 *   Backward:  Reviewer → Initiator, Approver → Reviewer
 *   Exception: Initiator → Exception, Reviewer → Exception, Approver → Exception
 *   Resolve:   Exception → Closed
 *
 * Also fixes Initiator is_start (only Initiator should be start state, not Reviewer).
 */

import { Migration } from '@nocobase/server';

export default class SeedStateMachine extends Migration {
  appVersion = '<= 99.99.99';

  async up() {
    const db = this.db;
    const stateRepo = db.getRepository('bw_master_state');
    const transitionRepo = db.getRepository('bw_master_transition');

    // ── Known IDs ─────────────────────────────────────────────────────────
    const VERSION_ID = 'a58cad7d-3141-4601-8dfd-e8274a11711d';
    const INITIATOR_ID = '621aa095-e33d-4358-b0da-f64bbf99cbc0';
    const REVIEWER_ID = 'c844e8bd-1368-4ae5-aa4e-5779726e4e66';
    const APPROVERS_GROUP = 'c78fef28-1c6a-4a90-9e0f-e2df4061fbca';
    const QA_GROUP = 'f09601bd-7256-49b8-bcdb-22fc8009b6f3';

    // ── Fix Reviewer: should not be a start state ─────────────────────────
    const reviewer = await stateRepo.findOne({ filter: { id: REVIEWER_ID } });
    if (reviewer && reviewer.get('is_start')) {
      await stateRepo.update({ filter: { id: REVIEWER_ID }, values: { is_start: false } });
      this.app.logger.info('[bw-migration] Fixed Reviewer is_start → false');
    }

    // ── Create missing states (idempotent) ────────────────────────────────
    const statesToCreate = [
      {
        code: 'APR',
        name: 'Approver',
        is_start: false,
        is_end: false,
        assigned_group_id: APPROVERS_GROUP,
        version_id: VERSION_ID,
        sequence: 3,
      },
      {
        code: 'EXC',
        name: 'Exception',
        is_start: false,
        is_end: false,
        assigned_group_id: QA_GROUP,
        version_id: VERSION_ID,
        sequence: 4,
      },
      {
        code: 'CLS',
        name: 'Closed',
        is_start: false,
        is_end: true,
        assigned_group_id: null,
        version_id: VERSION_ID,
        sequence: 5,
      },
    ];

    const createdStateIds: Record<string, string> = {};

    for (const stateData of statesToCreate) {
      const existing = await stateRepo.findOne({
        filter: { code: stateData.code, version_id: VERSION_ID },
      });
      if (existing) {
        createdStateIds[stateData.code] = existing.get('id') as string;
        this.app.logger.info(`[bw-migration] State "${stateData.name}" already exists`);
      } else {
        const created = await stateRepo.create({ values: stateData });
        createdStateIds[stateData.code] = created.get('id') as string;
        this.app.logger.info(`[bw-migration] Created state "${stateData.name}" → ${created.get('id')}`);
      }
    }

    const APPROVER_ID = createdStateIds['APR'];
    const EXCEPTION_ID = createdStateIds['EXC'];
    const CLOSED_ID = createdStateIds['CLS'];

    // ── Create transitions (idempotent) ───────────────────────────────────
    const transitions = [
      // Forward flow
      { name: 'Submit to Review', from: INITIATOR_ID, to: REVIEWER_ID, trigger: 'user' },
      { name: 'Forward to Approval', from: REVIEWER_ID, to: APPROVER_ID, trigger: 'user' },
      { name: 'Approve & Close', from: APPROVER_ID, to: CLOSED_ID, trigger: 'user' },

      // Backward flow
      { name: 'Send Back to Initiator', from: REVIEWER_ID, to: INITIATOR_ID, trigger: 'user' },
      { name: 'Send Back to Reviewer', from: APPROVER_ID, to: REVIEWER_ID, trigger: 'user' },

      // Exception flow
      { name: 'Report Exception', from: INITIATOR_ID, to: EXCEPTION_ID, trigger: 'user' },
      { name: 'Report Exception', from: REVIEWER_ID, to: EXCEPTION_ID, trigger: 'user' },
      { name: 'Report Exception', from: APPROVER_ID, to: EXCEPTION_ID, trigger: 'user' },

      // Exception resolution
      { name: 'Close Exception', from: EXCEPTION_ID, to: CLOSED_ID, trigger: 'user' },
    ];

    for (const t of transitions) {
      const existing = await transitionRepo.findOne({
        filter: {
          version_id: VERSION_ID,
          from_state_id: t.from,
          to_state_id: t.to,
        },
      });
      if (!existing) {
        await transitionRepo.create({
          values: {
            name: t.name,
            version_id: VERSION_ID,
            from_state_id: t.from,
            to_state_id: t.to,
            trigger_type: t.trigger,
          },
        });
        this.app.logger.info(`[bw-migration] Created transition: ${t.name} (${t.from} → ${t.to})`);
      } else {
        this.app.logger.info(`[bw-migration] Transition already exists: ${t.name}`);
      }
    }

    this.app.logger.info('[bw-migration] State machine seed complete');
  }
}

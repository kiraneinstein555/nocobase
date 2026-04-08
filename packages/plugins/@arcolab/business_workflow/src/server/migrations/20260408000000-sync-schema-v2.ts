/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * Migration: 20260408000000-sync-schema-v2
 *
 * Syncs all bw_* collection tables to add columns that were missing
 * from the original schema:
 *
 * Master Layer
 *   bw_master_definition      : created_at, updated_at
 *   bw_master_version         : activated_by, activated_at, created_at, updated_at
 *   bw_master_state           : comment_rule, parallel_group_id, created_at, updated_at
 *   bw_master_parallel_group  : created_at
 *   bw_master_notification_rule: template_id, created_at
 *   bw_master_precondition_rule: created_at
 *   bw_master_signature_requirement: created_at
 *
 * Runtime Layer
 *   bw_runtime_instance       : current_state_id, started_by, started_at, ended_at, created_at, updated_at
 *   bw_runtime_task           : opened_at, closed_at, created_at
 *   bw_runtime_state_transition: created_at
 *   bw_runtime_exception      : created_at
 *   bw_runtime_delegation     : created_at
 *
 * Support Layer
 *   bw_support_group          : created_at  (isa95_scope + designation_rule type changed in app layer)
 *   bw_support_role_mapping   : created_at
 *   bw_support_timer_job      : created_at
 *   bw_support_group_user     : job_type, created_at
 */

import { Migration } from '@nocobase/server';

const ALL_BW_COLLECTIONS = [
  'bw_master_definition',
  'bw_master_version',
  'bw_master_state',
  'bw_master_parallel_group',
  'bw_master_notification_rule',
  'bw_master_precondition_rule',
  'bw_master_signature_requirement',
  'bw_runtime_instance',
  'bw_runtime_task',
  'bw_runtime_state_transition',
  'bw_runtime_exception',
  'bw_runtime_audit',
  'bw_runtime_delegation',
  'bw_support_group',
  'bw_support_role_mapping',
  'bw_support_timer_job',
  'bw_support_group_user',
];

export default class SyncSchemaV2 extends Migration {
  on = 'afterLoad';
  appVersion = '<= 99.99.99';

  async up() {
    const { db } = this.context;

    for (const name of ALL_BW_COLLECTIONS) {
      const collection = db.getCollection(name);
      if (!collection) {
        this.app.log.warn(`[bw migration] Collection not found: ${name} — skipping`);
        continue;
      }

      try {
        await collection.sync({ alter: { drop: false } });
        this.app.log.info(`[bw migration] Synced table: ${name}`);
      } catch (err: any) {
        this.app.log.error(`[bw migration] Failed to sync ${name}: ${err.message}`);
      }
    }

    // ── Alter bw_support_group column types: varchar/text → json ─────────
    // isa95_scope and designation_rule must store structured JSON per spec.
    // Existing plain-string values are wrapped as JSON strings before the cast.
    const queryInterface = db.sequelize.getQueryInterface();
    const dialect = db.sequelize.getDialect();
    if (dialect === 'postgres') {
      try {
        await db.sequelize.query(`
          UPDATE bw_support_group
          SET isa95_scope = '"' || isa95_scope || '"'
          WHERE isa95_scope IS NOT NULL
            AND isa95_scope NOT LIKE '[%'
            AND isa95_scope NOT LIKE '{%'
            AND isa95_scope NOT LIKE '"%'
        `);
        await db.sequelize.query(
          `ALTER TABLE bw_support_group ALTER COLUMN isa95_scope TYPE json USING isa95_scope::json`,
        );
        await db.sequelize.query(`
          UPDATE bw_support_group
          SET designation_rule = '"' || designation_rule || '"'
          WHERE designation_rule IS NOT NULL
            AND designation_rule NOT LIKE '[%'
            AND designation_rule NOT LIKE '{%'
            AND designation_rule NOT LIKE '"%'
        `);
        await db.sequelize.query(
          `ALTER TABLE bw_support_group ALTER COLUMN designation_rule TYPE json USING designation_rule::json`,
        );
        this.app.log.info('[bw migration] bw_support_group: isa95_scope + designation_rule → json');
      } catch (err: any) {
        // Column may already be json type — safe to ignore
        this.app.log.warn(`[bw migration] bw_support_group json alter skipped: ${err.message}`);
      }
    }
  }

  async down() {
    // Non-destructive migration — no rollback needed.
  }
}

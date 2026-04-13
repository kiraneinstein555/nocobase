/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * Migration: re-run injectWorkflowField for every collection that already has
 * bw_workflow_instance_id so the new bw_status / bw_mode / bw_started_at …
 * columns are added to existing business tables.
 */
import { Migration } from '@nocobase/server';

export default class InjectFullWorkflowFieldsMigration extends Migration {
  on = 'afterLoad';
  appVersion = '>=0.1.0';

  async up() {
    const db = this.db;
    const app = this.app;

    // Find all collections that already have bw_workflow_instance_id injected
    const fieldsRepo = db.getRepository('fields');
    if (!fieldsRepo) return;

    const existingInjections = await fieldsRepo.find({
      filter: { name: 'bw_workflow_instance_id' },
      paginate: false,
    } as any);

    const collectionNames = new Set<string>(
      existingInjections
        .map((f: any) => f.get('collectionName') as string)
        .filter((n: string) => n && !n.startsWith('bw_')),
    );

    app.logger.info(`[bw migration] Re-injecting workflow fields into ${collectionNames.size} collection(s)`);

    for (const collectionName of collectionNames) {
      const collection = db.getCollection(collectionName);
      if (!collection) continue;

      // Only add the NEW columns if they are missing — safe, idempotent
      const newScalarFields: Array<{ name: string; type: string }> = [
        { name: 'bw_status', type: 'string' },
        { name: 'bw_mode', type: 'string' },
        { name: 'bw_started_at', type: 'datetime' },
        { name: 'bw_ended_at', type: 'datetime' },
        { name: 'bw_definition_id', type: 'uuid' },
        { name: 'bw_version_id', type: 'uuid' },
        { name: 'bw_current_state_id', type: 'uuid' },
        { name: 'bw_started_by_id', type: 'integer' },
      ];

      let added = 0;
      for (const f of newScalarFields) {
        if (!collection.getField(f.name)) {
          collection.addField(f.name, { type: f.type });
          added++;
        }
      }

      if (added > 0) {
        try {
          await collection.sync({ alter: { drop: false } });
          app.logger.info(`[bw migration] Added ${added} new columns to ${collectionName}`);
        } catch (e: any) {
          app.logger.error(`[bw migration] Failed to sync ${collectionName}: ${e.message}`);
        }
      }
    }
  }
}

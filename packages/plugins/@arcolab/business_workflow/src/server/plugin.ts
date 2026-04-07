/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/server';
import { UiSchemaRepository } from '@nocobase/plugin-ui-schema-storage';
import { getAllFormSchemas } from './form-schemas';

const ALL_COLLECTIONS = [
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

export class BusinessWorkflowServer extends Plugin {
  async beforeLoad() {
    // Collections are auto-loaded from the collections/ directory
  }

  async load() {
    const actions: string[] = [];
    for (const collection of ALL_COLLECTIONS) {
      actions.push(`${collection}:*`);
    }

    this.app.acl.registerSnippet({
      name: `pm.${this.name}`,
      actions,
    });

    // Ensure all plugin tables exist in the database
    for (const name of ALL_COLLECTIONS) {
      const collection = this.db.getCollection(name);
      if (collection) {
        await collection.sync({ alter: { drop: false } });
      }
    }

    // Seed form schemas into ui_schemas after all plugins are loaded
    this.app.on('afterStart', async () => {
      await this.seedFormSchemas();
    });
  }

  async install() {
    // Sync all collection tables on first install
    for (const name of ALL_COLLECTIONS) {
      const collection = this.db.getCollection(name);
      if (collection) {
        await collection.sync();
      }
    }

    // Seed form schemas into ui_schemas table
    await this.seedFormSchemas();
  }

  private async seedFormSchemas() {
    const repo = this.db.getRepository<UiSchemaRepository>('uiSchemas');
    if (!repo) return;

    const allSchemas = getAllFormSchemas();
    for (const { uid, schema } of allSchemas) {
      const existing = await repo.getJsonSchema(uid);
      // Re-seed if missing or if the schema lacks FormBlockProvider (old grid-only format)
      const needsReseed =
        !existing || !existing.properties?.form || existing.properties?.form?.['x-decorator'] !== 'FormBlockProvider';
      if (needsReseed) {
        try {
          await repo.remove(uid);
        } catch {
          // Schema didn't exist; ignore
        }
        await repo.insert(schema);
      }
    }
  }

  async afterEnable() {}
  async afterDisable() {}
  async remove() {}
}

export default BusinessWorkflowServer;

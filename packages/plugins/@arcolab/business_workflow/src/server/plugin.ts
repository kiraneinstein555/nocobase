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
import { SupportService } from './support-service';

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
  supportService!: SupportService;

  async beforeLoad() {
    // Collections are auto-loaded from the collections/ directory
    this.db.addMigrations({
      namespace: this.name,
      directory: __dirname + '/migrations',
    });
  }

  async load() {
    this.supportService = new SupportService(this.db);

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

    // ── Dynamic collection picker API ─────────────────────────────────────
    // Returns the list of user-created business collections for the
    // collection_name dropdown in bw_runtime_instance (Dry-Run attachment).
    // Query the `collections` repository (DB table) directly — this table only holds
    // user-created collections and has reliable name/title columns.
    // Plugin-registered collections (bw_*, etc.) are loaded from files and NOT stored
    // in this table, so complex exclusion lists are unnecessary.
    const SYSTEM_EXCLUDED_NAMES = new Set(['users', 'roles']);

    this.app.resourcer.define({
      name: 'bw_workflow',
      actions: {
        listCollections: async (ctx: any, next: any) => {
          const repo = ctx.db.getRepository('collections');
          if (!repo) {
            ctx.body = [];
            return next();
          }

          const records = await repo.find({ paginate: false });
          const options = records
            .filter((r: any) => !SYSTEM_EXCLUDED_NAMES.has(r.get('name')))
            .map((r: any) => ({
              label: r.get('title') || r.get('name'),
              value: r.get('name'),
            }))
            .sort((a: any, b: any) => a.label.localeCompare(b.label));

          // Return plain array — avoids any response-wrapper ambiguity on the client
          ctx.body = options;
          await next();
        },
      },
    });

    // All logged-in users can fetch the collection list (needed to render the dropdown)
    this.app.acl.allow('bw_workflow', 'listCollections', 'loggedIn');

    // ── Support validation hooks ──────────────────────────────────────────

    // When a group-user mapping is created, validate the user has a role mapping
    this.db.on('bw_support_group_user.afterCreate', async (model: any) => {
      const userId = model.get('user_id');
      try {
        await this.supportService.validateUserRoleMapping(userId);
      } catch (err: any) {
        this.app.logger.warn(`Support: ${err.message}`);
      }
    });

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
      try {
        await repo.remove(uid);
      } catch {
        // Schema didn't exist; ignore
      }
      await repo.insert(schema);
    }
  }

  async afterEnable() {}
  async afterDisable() {}
  async remove() {}
}

export default BusinessWorkflowServer;

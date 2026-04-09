/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * Migration: 20260409000000-fix-form-datasource
 *
 * Removes `dataSource: 'main'` from all stored bw_* form schemas.
 *
 * Root cause:
 *   FormBlockProvider receives `dataSource: 'main'` from x-decorator-props.
 *   This causes BlockProvider → useAssociationNames('main') → getCm('main')
 *   to use the global CollectionManager (which doesn't know about bw_*
 *   collections registered via ExtendCollectionsProvider). As a result,
 *   getAssociationAppends() computes an empty appends array, the `get`
 *   request omits ?appends[]=..., and association fields are blank.
 *
 * Fix:
 *   Without dataSource BlockProvider calls useAssociationNames(undefined)
 *   → getCm(undefined) → returns the extended CM from context → finds
 *   bw_* fields → appends are computed correctly → associations load.
 */

import { UiSchemaRepository } from '@nocobase/plugin-ui-schema-storage';
import { Migration } from '@nocobase/server';
import { getAllFormSchemas } from '../form-schemas';

export default class extends Migration {
  on = 'afterLoad';
  appVersion = '<= 99.99.99';

  async up() {
    const repo = this.db.getRepository<UiSchemaRepository>('uiSchemas');
    if (!repo) {
      this.app.logger.warn('[bw] uiSchemas repository not available, skipping');
      return;
    }

    const allSchemas = getAllFormSchemas();

    for (const { uid, schema } of allSchemas) {
      // Delete old schema tree (ignore if not present)
      const existing = await repo.findOne({ filter: { 'x-uid': uid } });
      if (existing) {
        const t = await this.db.sequelize.transaction();
        try {
          await repo.remove(uid, { transaction: t });
          await repo.insert(schema, { transaction: t });
          await t.commit();
          this.app.logger.info(`[bw] Re-seeded form schema: ${uid}`);
        } catch (err: any) {
          await t.rollback();
          this.app.logger.error(`[bw] Failed to re-seed ${uid}: ${err.message}`);
          throw err;
        }
      } else {
        // Not in DB yet (first install already handled by earlier migration) — insert fresh
        await repo.insert(schema);
        this.app.logger.info(`[bw] Inserted new form schema: ${uid}`);
      }
    }
  }
}

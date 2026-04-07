/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { UiSchemaRepository } from '@nocobase/plugin-ui-schema-storage';
import { Migration } from '@nocobase/server';
import { getAllFormSchemas } from '../form-schemas';

export default class extends Migration {
  on = 'afterLoad';

  async up() {
    const repo = this.db.getRepository<UiSchemaRepository>('uiSchemas');
    if (!repo) {
      this.app.logger.warn('[business-workflow] uiSchemas repository not available, skipping form schema seeding');
      return;
    }

    const allSchemas = getAllFormSchemas();
    for (const { uid, schema } of allSchemas) {
      const existing = await repo.findOne({ filter: { 'x-uid': uid } });
      if (!existing) {
        await repo.insert(schema);
        this.app.logger.info(`[business-workflow] Seeded UI schema: ${uid}`);
      }
    }
  }
}

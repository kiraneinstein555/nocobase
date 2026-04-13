/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * Migration: 20260409120000-version-collection-attachment
 *
 * Adds two new columns to bw_master_version:
 *   - collection_name  VARCHAR(255)  — the business collection this version is attached to
 *   - mode             VARCHAR(50)   — 'dry_run' | 'enforced'
 *
 * These fields enable Phase 1 (Configure & Dry-Run) and Phase 2 (Enforced) workflow
 * attachment per §18.2 of the Business Workflow spec.
 *
 * The migration is idempotent (uses ALTER TABLE … ADD COLUMN IF NOT EXISTS).
 */

import { Migration } from '@nocobase/server';

export default class extends Migration {
  on = 'afterLoad';
  appVersion = '<= 99.99.99';

  async up() {
    const seq = this.db.sequelize;

    await seq
      .query(`ALTER TABLE "bw_master_version" ADD COLUMN IF NOT EXISTS "collection_name" VARCHAR(255);`)
      .catch((err: Error) => {
        this.app.logger.error(`[bw] Failed to add collection_name to bw_master_version: ${err.message}`);
        throw err;
      });

    await seq
      .query(`ALTER TABLE "bw_master_version" ADD COLUMN IF NOT EXISTS "mode" VARCHAR(50);`)
      .catch((err: Error) => {
        this.app.logger.error(`[bw] Failed to add mode to bw_master_version: ${err.message}`);
        throw err;
      });

    this.app.logger.info('[bw] bw_master_version: added collection_name and mode columns');
  }
}

/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';

/**
 * Fix Support layer DB schema:
 *
 * 1. bw_support_group.isa95_scope       json → varchar(255)
 * 2. bw_support_group.designation_rule  json → text
 * 3. bw_support_group_user              drop stale camelCase columns (groupId, userId)
 *                                       that coexist with the correct snake_case ones
 *
 * Root cause of "invalid input syntax for type json":
 *   NocoBase renders json-typed fields as plain textareas.
 *   PostgreSQL rejects any value that is not valid JSON (e.g. plain text).
 *   Converting these to string/text lets users type freely without errors.
 */
export default class extends Migration {
  on = 'afterLoad';

  async up() {
    const seq = this.db.sequelize;

    // ── 1. bw_support_group: isa95_scope json → varchar ────────────────────
    await seq
      .query(
        `
      ALTER TABLE "bw_support_group"
        ALTER COLUMN "isa95_scope" TYPE varchar(255)
          USING CASE
            WHEN "isa95_scope" IS NULL THEN NULL
            ELSE trim(both '"' from "isa95_scope"::text)
          END;
    `,
      )
      .catch((e: Error) => {
        // Already varchar — skip
        if (!e.message.includes('cannot be cast')) throw e;
      });

    // ── 2. bw_support_group: designation_rule json → text ──────────────────
    await seq
      .query(
        `
      ALTER TABLE "bw_support_group"
        ALTER COLUMN "designation_rule" TYPE text
          USING CASE
            WHEN "designation_rule" IS NULL THEN NULL
            ELSE "designation_rule"::text
          END;
    `,
      )
      .catch((e: Error) => {
        if (!e.message.includes('cannot be cast')) throw e;
      });

    // ── 3. bw_support_group_user: drop stale camelCase columns ────────────
    // Both groupId/userId (old) and group_id/user_id (new) exist.
    // Drop the old ones so the collection only uses snake_case FKs.
    for (const col of ['"groupId"', '"userId"']) {
      await seq
        .query(
          `
        ALTER TABLE "bw_support_group_user" DROP COLUMN IF EXISTS ${col};
      `,
        )
        .catch(() => {
          /* column already gone */
        });
    }

    this.app.logger.info('[bw] Support schema migration complete');
  }
}

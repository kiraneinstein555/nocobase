/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * Migration: Fix missing assigned_group_id on non-end states
 *
 * Contract:
 * - Every non-end state MUST have assigned_group_id set.
 * - This enables strict task ownership enforcement (assigned_to must be non-null).
 *
 * Idempotent:
 * - Only updates states where is_end=false AND assigned_group_id is NULL/empty.
 */
import { Migration } from '@nocobase/server';

export default class FixMissingStateGroups extends Migration {
  appVersion = '<= 99.99.99';

  async up() {
    const stateRepo = this.db.getRepository('bw_master_state');
    const groupRepo = this.db.getRepository('bw_support_group');
    if (!stateRepo || !groupRepo) return;

    const resolveGroupIdByName = async (name: string): Promise<string> => {
      const group = await groupRepo.findOne({ filter: { name } }).catch(() => null);
      if (!group) {
        throw new Error(`[bw] Migration config error: support group "${name}" not found`);
      }
      return String(group.get('id'));
    };

    const reviewerGroupId = await resolveGroupIdByName('Reviewers');
    const initiatorGroupId = await resolveGroupIdByName('Initiators');

    const states = await stateRepo
      .find({
        paginate: false,
      })
      .catch(() => []);

    for (const s of states) {
      const isEnd = !!s.get('is_end');
      if (isEnd) continue;

      const current = s.get('assigned_group_id');
      if (current) continue;

      const name = String(s.get('name') || '');
      if (name === 'Reviewer') {
        await stateRepo.update({
          filter: { id: s.get('id') },
          values: { assigned_group_id: reviewerGroupId },
        });
        this.app.logger.info(`[bw-migration] Set assigned_group_id for state "${name}" → Reviewers`);
      } else if (name === 'Initiator') {
        await stateRepo.update({
          filter: { id: s.get('id') },
          values: { assigned_group_id: initiatorGroupId },
        });
        this.app.logger.info(`[bw-migration] Set assigned_group_id for state "${name}" → Initiators`);
      }
    }
  }
}

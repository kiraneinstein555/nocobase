/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Migration } from '@nocobase/server';

export default class AddInstanceLockAssignment extends Migration {
  on = 'afterLoad';
  appVersion = '<= 99.99.99';

  async up() {
    const db = this.db;

    // The collection definition now includes is_locked, assignedGroup, assignedTo.
    // collection.sync({ alter: { drop: false } }) will add missing columns
    // without dropping existing ones.
    const collection = db.getCollection('bw_runtime_instance');
    if (collection) {
      await collection.sync({ alter: { drop: false } });
      console.log('[bw migration] Synced bw_runtime_instance with is_locked, assigned_group_id, assigned_to');
    }
  }
}

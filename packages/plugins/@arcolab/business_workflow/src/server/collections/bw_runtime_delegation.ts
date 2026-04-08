/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineCollection } from '@nocobase/database';

export default defineCollection({
  name: 'bw_runtime_delegation',
  title: 'Delegations',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'belongsTo',
      name: 'task',
      target: 'bw_runtime_task',
      foreignKey: 'task_id',
    },
    {
      type: 'belongsTo',
      name: 'delegator',
      target: 'users',
      foreignKey: 'delegated_by',
    },
    {
      type: 'belongsTo',
      name: 'delegate',
      target: 'users',
      foreignKey: 'delegated_to',
    },
    { type: 'datetime', name: 'start_at' },
    { type: 'datetime', name: 'end_at' },
    { type: 'text', name: 'reason' },
    { type: 'date', name: 'created_at' },
  ],
});

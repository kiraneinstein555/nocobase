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
  name: 'bw_runtime_task',
  title: 'Workflow Tasks',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'belongsTo',
      name: 'instance',
      target: 'bw_runtime_instance',
      foreignKey: 'instance_id',
    },
    {
      type: 'belongsTo',
      name: 'state',
      target: 'bw_master_state',
      foreignKey: 'state_id',
    },
    {
      type: 'belongsTo',
      name: 'assigned_group',
      target: 'bw_support_group',
      foreignKey: 'assigned_group_id',
    },
    {
      type: 'belongsTo',
      name: 'assignee',
      target: 'users',
      foreignKey: 'assigned_to',
    },
    {
      type: 'string',
      name: 'status',
      interface: 'select',
      uiSchema: { title: 'Status', enum: ['open', 'completed', 'sent_back', 'rejected'] },
    },
    { type: 'datetime', name: 'opened_at' },
    { type: 'datetime', name: 'closed_at' },
    { type: 'date', name: 'created_at' },
  ],
});

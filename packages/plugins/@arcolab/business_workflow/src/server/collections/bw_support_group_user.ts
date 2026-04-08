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
  name: 'bw_support_group_user',
  title: 'Group User Mapping',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'belongsTo',
      name: 'group',
      target: 'bw_support_group',
      foreignKey: 'group_id',
      interface: 'recordPicker',
      uiSchema: { title: 'Group', required: true },
    },
    {
      type: 'belongsTo',
      name: 'user',
      target: 'users',
      foreignKey: 'user_id',
      interface: 'recordPicker',
      uiSchema: { title: 'User', required: true },
    },
    {
      type: 'string',
      name: 'job_type',
      interface: 'select',
      uiSchema: { title: 'Job Type', enum: ['reminder', 'escalation', 'auto_transition'] },
    },
    { type: 'date', name: 'created_at' },
  ],
});

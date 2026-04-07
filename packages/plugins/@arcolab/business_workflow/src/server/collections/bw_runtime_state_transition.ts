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
  name: 'bw_runtime_state_transition',
  title: 'State Transitions',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'belongsTo',
      name: 'instance',
      target: 'bw_runtime_instance',
      foreignKey: 'instance_id',
    },
    { type: 'uuid', name: 'from_state_id' },
    { type: 'uuid', name: 'to_state_id' },
    { type: 'uuid', name: 'user_id' },
    {
      type: 'string',
      name: 'trigger_type',
      interface: 'select',
      uiSchema: { title: 'Trigger Type', enum: ['user', 'system', 'rule'] },
    },
    { type: 'text', name: 'comment', interface: 'textarea' },
  ],
});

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
  name: 'bw_runtime_exception',
  title: 'Workflow Exceptions',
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
    { type: 'json', name: 'deviation_fields' },
    {
      type: 'string',
      name: 'decision',
      interface: 'select',
      uiSchema: { title: 'Decision', enum: ['acceptable', 'notAcceptable'] },
    },
    {
      type: 'belongsTo',
      name: 'returnState',
      target: 'bw_master_state',
      foreignKey: 'return_state_id',
    },
    { type: 'text', name: 'justification' },
    {
      type: 'belongsTo',
      name: 'creator',
      target: 'users',
      foreignKey: 'created_by',
    },
    { type: 'date', name: 'created_at' },
  ],
});

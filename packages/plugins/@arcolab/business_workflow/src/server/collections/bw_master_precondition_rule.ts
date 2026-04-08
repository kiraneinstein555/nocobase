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
  name: 'bw_master_precondition_rule',
  title: 'Precondition Rules',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'rule_type',
      interface: 'select',
      uiSchema: {
        title: 'Rule Type',
        enum: ['mandatory_field', 'business_rule', 'deviation_resolved'],
      },
    },
    {
      type: 'json',
      name: 'rule_expression',
      interface: 'json',
      uiSchema: { title: 'Expression' },
    },
    {
      type: 'belongsTo',
      name: 'state',
      target: 'bw_master_state',
      foreignKey: 'state_id',
      interface: 'recordPicker',
      uiSchema: { title: 'State' },
    },
    { type: 'date', name: 'created_at' },
  ],
});

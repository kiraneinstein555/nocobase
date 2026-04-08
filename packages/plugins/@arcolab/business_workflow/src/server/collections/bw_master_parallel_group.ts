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
  name: 'bw_master_parallel_group',
  title: 'Parallel Groups',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { title: 'Parallel Block Name' },
    },
    {
      type: 'string',
      name: 'negative_flow_rule',
      interface: 'select',
      uiSchema: { title: 'Negative Flow Rule', enum: ['SINGLE', 'ALL'] },
    },
    {
      type: 'belongsTo',
      name: 'version',
      target: 'bw_master_version',
      foreignKey: 'version_id',
      interface: 'recordPicker',
      uiSchema: { title: 'Workflow Version' },
    },
    { type: 'date', name: 'created_at' },
  ],
});

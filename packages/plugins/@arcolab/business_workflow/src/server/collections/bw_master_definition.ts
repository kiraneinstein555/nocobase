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
  name: 'bw_master_definition',
  title: 'Workflow Master Definitions',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { title: 'Name', required: true },
    },
    {
      type: 'string',
      name: 'code',
      interface: 'input',
      uiSchema: { title: 'Code', required: true },
    },
    {
      type: 'text',
      name: 'description',
      interface: 'textarea',
      uiSchema: { title: 'Description' },
    },
    {
      type: 'string',
      name: 'status',
      interface: 'select',
      uiSchema: { title: 'Status', enum: ['draft', 'active', 'retired'] },
    },
    {
      type: 'belongsTo',
      name: 'createdByUser',
      target: 'users',
      foreignKey: 'created_by',
    },
    { type: 'date', name: 'created_at' },
    { type: 'date', name: 'updated_at' },
  ],
});

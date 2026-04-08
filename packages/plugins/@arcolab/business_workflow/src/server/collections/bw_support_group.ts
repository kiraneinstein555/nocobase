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
  name: 'bw_support_group',
  title: 'Workflow Groups',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { title: 'Group Name', required: true },
    },
    {
      type: 'text',
      name: 'description',
      interface: 'textarea',
      uiSchema: { title: 'Description' },
    },
    {
      type: 'json',
      name: 'isa95_scope',
      interface: 'json',
      uiSchema: { title: 'ISA-95 Scope' },
    },
    {
      type: 'json',
      name: 'designation_rule',
      interface: 'json',
      uiSchema: { title: 'Designation Rule' },
    },
    {
      type: 'hasMany',
      name: 'members',
      target: 'bw_support_group_user',
      foreignKey: 'group_id',
    },
    { type: 'date', name: 'created_at' },
  ],
});

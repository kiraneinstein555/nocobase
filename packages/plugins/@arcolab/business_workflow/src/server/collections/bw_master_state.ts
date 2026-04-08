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
  name: 'bw_master_state',
  title: 'Workflow States',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { title: 'State Name', required: true },
    },
    {
      type: 'string',
      name: 'code',
      interface: 'input',
      uiSchema: { title: 'State Code', required: true },
    },
    {
      type: 'integer',
      name: 'sequence',
      interface: 'input-number',
      uiSchema: { title: 'Sequence' },
    },
    {
      type: 'boolean',
      name: 'is_start',
      interface: 'switch',
      uiSchema: { title: 'Start State' },
    },
    {
      type: 'boolean',
      name: 'is_end',
      interface: 'switch',
      uiSchema: { title: 'End State' },
    },
    {
      type: 'json',
      name: 'permissions',
      interface: 'json',
      uiSchema: { title: 'Permissions' },
    },
    {
      type: 'belongsTo',
      name: 'assigned_group',
      target: 'bw_support_group',
      foreignKey: 'assigned_group_id',
      interface: 'recordPicker',
      uiSchema: { title: 'Assigned Group' },
    },
    {
      type: 'belongsTo',
      name: 'version',
      target: 'bw_master_version',
      foreignKey: 'version_id',
      interface: 'recordPicker',
      uiSchema: { title: 'Workflow Version' },
    },
    {
      type: 'string',
      name: 'comment_rule',
      interface: 'select',
      uiSchema: { title: 'Comment Rule', enum: ['optional', 'mandatory', 'none'] },
    },
    {
      type: 'belongsTo',
      name: 'parallelGroup',
      target: 'bw_master_parallel_group',
      foreignKey: 'parallel_group_id',
      interface: 'recordPicker',
      uiSchema: { title: 'Parallel Group' },
    },
    { type: 'date', name: 'created_at' },
    { type: 'date', name: 'updated_at' },
  ],
});

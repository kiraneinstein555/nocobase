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
  name: 'bw_master_transition',
  title: 'Workflow Transitions (Design)',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { title: 'Transition Name' },
    },
    {
      type: 'string',
      name: 'trigger_type',
      interface: 'select',
      uiSchema: {
        title: 'Trigger Type',
        enum: [
          { label: 'User', value: 'user' },
          { label: 'Rule', value: 'rule' },
          { label: 'Timer', value: 'timer' },
          { label: 'Auto', value: 'auto' },
        ],
      },
    },
    {
      type: 'json',
      name: 'guard_expression',
      interface: 'json',
      uiSchema: { title: 'Guard Expression' },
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
      type: 'belongsTo',
      name: 'fromState',
      target: 'bw_master_state',
      foreignKey: 'from_state_id',
      interface: 'recordPicker',
      uiSchema: { title: 'From State' },
    },
    {
      type: 'belongsTo',
      name: 'toState',
      target: 'bw_master_state',
      foreignKey: 'to_state_id',
      interface: 'recordPicker',
      uiSchema: { title: 'To State' },
    },
    { type: 'date', name: 'created_at' },
    { type: 'date', name: 'updated_at' },
  ],
});

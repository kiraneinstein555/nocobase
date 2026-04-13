/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_master_transition',
  title: 'Workflow Transitions (Design)',
  fields: [
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Transition Name', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'trigger_type',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Trigger Type',
        'x-component': 'Select',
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
      uiSchema: { type: 'string', title: 'Guard Expression', 'x-component': 'Input.JSON' },
    },
    {
      type: 'belongsTo',
      name: 'version',
      collectionName: 'bw_master_transition',
      target: 'bw_master_version',
      foreignKey: 'version_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Workflow Version',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'version_number', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'fromState',
      collectionName: 'bw_master_transition',
      target: 'bw_master_state',
      foreignKey: 'from_state_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'From State',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'toState',
      collectionName: 'bw_master_transition',
      target: 'bw_master_state',
      foreignKey: 'to_state_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'To State',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'date',
      name: 'created_at',
      interface: 'createdAt',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
    {
      type: 'date',
      name: 'updated_at',
      interface: 'updatedAt',
      uiSchema: { type: 'string', title: 'Updated At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

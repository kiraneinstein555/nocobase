/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_runtime_state_transition',
  title: 'State Transitions',
  fields: [
    {
      type: 'belongsTo',
      name: 'instance',
      collectionName: 'bw_runtime_state_transition',
      target: 'bw_runtime_instance',
      foreignKey: 'instance_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Instance',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'collection_name', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'fromState',
      collectionName: 'bw_runtime_state_transition',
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
      collectionName: 'bw_runtime_state_transition',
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
      type: 'belongsTo',
      name: 'user',
      collectionName: 'bw_runtime_state_transition',
      target: 'users',
      foreignKey: 'user_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'User',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
      },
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
          { label: 'System', value: 'system' },
          { label: 'Rule', value: 'rule' },
        ],
      },
    },
    {
      type: 'text',
      name: 'comment',
      interface: 'textarea',
      uiSchema: { type: 'string', title: 'Comment', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'date',
      name: 'created_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

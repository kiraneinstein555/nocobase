/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_runtime_delegation',
  title: 'Delegations',
  fields: [
    {
      type: 'belongsTo',
      name: 'task',
      collectionName: 'bw_runtime_delegation',
      target: 'bw_runtime_task',
      foreignKey: 'task_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Task',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'status', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'delegator',
      collectionName: 'bw_runtime_delegation',
      target: 'users',
      foreignKey: 'delegated_by',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Delegated By',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'delegate',
      collectionName: 'bw_runtime_delegation',
      target: 'users',
      foreignKey: 'delegated_to',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Delegated To',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
      },
    },
    {
      type: 'datetime',
      name: 'start_at',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'Start At',
        'x-component': 'DatePicker',
        'x-component-props': { showTime: true },
      },
    },
    {
      type: 'datetime',
      name: 'end_at',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'End At',
        'x-component': 'DatePicker',
        'x-component-props': { showTime: true },
      },
    },
    {
      type: 'text',
      name: 'reason',
      interface: 'textarea',
      uiSchema: { type: 'string', title: 'Reason', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'date',
      name: 'created_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

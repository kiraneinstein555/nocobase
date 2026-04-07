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
        'x-component-props': { multiple: false, fieldNames: { label: 'id', value: 'id' } },
      },
    },
    {
      type: 'uuid',
      name: 'delegated_by',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Delegated By', 'x-component': 'Input' },
    },
    {
      type: 'uuid',
      name: 'delegated_to',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Delegated To', 'x-component': 'Input' },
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
  ],
};

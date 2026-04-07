/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_runtime_task',
  title: 'Workflow Tasks',
  fields: [
    {
      type: 'belongsTo',
      name: 'instance',
      collectionName: 'bw_runtime_task',
      target: 'bw_runtime_instance',
      foreignKey: 'instance_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Instance',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'id', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'state',
      collectionName: 'bw_runtime_task',
      target: 'bw_master_state',
      foreignKey: 'state_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'State',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'assigned_group',
      collectionName: 'bw_runtime_task',
      target: 'bw_support_group',
      foreignKey: 'assigned_group_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Assigned Group',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'uuid',
      name: 'assigned_to',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Assigned To', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'status',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Status',
        'x-component': 'Select',
        enum: [
          { label: 'Open', value: 'open' },
          { label: 'Completed', value: 'completed' },
          { label: 'Sent Back', value: 'sent_back' },
          { label: 'Rejected', value: 'rejected' },
        ],
      },
    },
  ],
};

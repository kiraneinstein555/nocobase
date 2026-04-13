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
        'x-component-props': { multiple: false, fieldNames: { label: 'collection_name', value: 'id' } },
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
      type: 'belongsTo',
      name: 'assignee',
      collectionName: 'bw_runtime_task',
      target: 'users',
      foreignKey: 'assigned_to',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Assigned To',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
      },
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
    {
      type: 'datetime',
      name: 'opened_at',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'Opened At',
        'x-component': 'DatePicker',
        'x-component-props': { showTime: true },
      },
    },
    {
      type: 'datetime',
      name: 'closed_at',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'Closed At',
        'x-component': 'DatePicker',
        'x-component-props': { showTime: true },
      },
    },
    {
      type: 'date',
      name: 'created_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

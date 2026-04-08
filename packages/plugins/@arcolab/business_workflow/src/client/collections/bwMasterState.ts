/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_master_state',
  title: 'Workflow States',
  fields: [
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { type: 'string', title: 'State Name', 'x-component': 'Input', required: true },
    },
    {
      type: 'string',
      name: 'code',
      interface: 'input',
      uiSchema: { type: 'string', title: 'State Code', 'x-component': 'Input', required: true },
    },
    {
      type: 'integer',
      name: 'sequence',
      interface: 'integer',
      uiSchema: { type: 'number', title: 'Sequence', 'x-component': 'InputNumber' },
    },
    {
      type: 'boolean',
      name: 'is_start',
      interface: 'checkbox',
      uiSchema: { type: 'boolean', title: 'Start State', 'x-component': 'Checkbox' },
    },
    {
      type: 'boolean',
      name: 'is_end',
      interface: 'checkbox',
      uiSchema: { type: 'boolean', title: 'End State', 'x-component': 'Checkbox' },
    },
    {
      type: 'json',
      name: 'permissions',
      interface: 'json',
      uiSchema: { type: 'string', title: 'Permissions', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'belongsTo',
      name: 'assigned_group',
      collectionName: 'bw_master_state',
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
      name: 'version',
      collectionName: 'bw_master_state',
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
      type: 'string',
      name: 'comment_rule',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Comment Rule',
        'x-component': 'Select',
        enum: [
          { label: 'Optional', value: 'optional' },
          { label: 'Mandatory', value: 'mandatory' },
          { label: 'None', value: 'none' },
        ],
      },
    },
    {
      type: 'belongsTo',
      name: 'parallelGroup',
      collectionName: 'bw_master_state',
      target: 'bw_master_parallel_group',
      foreignKey: 'parallel_group_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Parallel Group',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'date',
      name: 'created_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
    {
      type: 'date',
      name: 'updated_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Updated At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

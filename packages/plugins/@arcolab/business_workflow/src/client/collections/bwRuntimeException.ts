/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_runtime_exception',
  title: 'Workflow Exceptions',
  fields: [
    {
      type: 'belongsTo',
      name: 'instance',
      collectionName: 'bw_runtime_exception',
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
      collectionName: 'bw_runtime_exception',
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
      type: 'json',
      name: 'deviation_fields',
      interface: 'json',
      uiSchema: { type: 'string', title: 'Deviation Fields', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'string',
      name: 'decision',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Decision',
        'x-component': 'Select',
        enum: [
          { label: 'Acceptable', value: 'acceptable' },
          { label: 'Not Acceptable', value: 'notAcceptable' },
        ],
      },
    },
    {
      type: 'belongsTo',
      name: 'returnState',
      collectionName: 'bw_runtime_exception',
      target: 'bw_master_state',
      foreignKey: 'return_state_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Return State',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'text',
      name: 'justification',
      interface: 'textarea',
      uiSchema: { type: 'string', title: 'Justification', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'belongsTo',
      name: 'creator',
      collectionName: 'bw_runtime_exception',
      target: 'users',
      foreignKey: 'created_by',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Created By',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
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

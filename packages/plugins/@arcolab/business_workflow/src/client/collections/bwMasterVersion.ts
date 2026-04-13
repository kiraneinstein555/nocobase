/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_master_version',
  title: 'Workflow Versions',
  fields: [
    {
      type: 'integer',
      name: 'version_number',
      interface: 'integer',
      uiSchema: { type: 'number', title: 'Version Number', 'x-component': 'InputNumber', required: true },
    },
    {
      type: 'string',
      name: 'collection_name',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Attached Collection',
        'x-component': 'CollectionNameSelect',
      },
    },
    {
      type: 'string',
      name: 'mode',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Mode',
        'x-component': 'Select',
        enum: [
          { label: 'Dry Run', value: 'dry_run' },
          { label: 'Enforced', value: 'enforced' },
        ],
      },
    },
    {
      type: 'boolean',
      name: 'is_active',
      interface: 'checkbox',
      uiSchema: { type: 'boolean', title: 'Is Active', 'x-component': 'Checkbox' },
    },
    {
      type: 'json',
      name: 'config_snapshot',
      interface: 'json',
      uiSchema: { type: 'string', title: 'Config Snapshot', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'belongsTo',
      name: 'definition',
      collectionName: 'bw_master_version',
      target: 'bw_master_definition',
      foreignKey: 'definition_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Definition',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'activatedByUser',
      collectionName: 'bw_master_version',
      target: 'users',
      foreignKey: 'activated_by',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Activated By',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
      },
    },
    {
      type: 'datetime',
      name: 'activated_at',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'Activated At',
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
    {
      type: 'date',
      name: 'updated_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Updated At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_workflow_ui_config',
  title: 'Workflow UI Field Config',
  fields: [
    {
      type: 'string',
      name: 'collection_name',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Collection Name', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'field_name',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Field Name', 'x-component': 'Input' },
    },
    {
      type: 'boolean',
      name: 'visible',
      interface: 'switch',
      uiSchema: { type: 'boolean', title: 'Visible', 'x-component': 'Switch' },
    },
    {
      type: 'integer',
      name: 'sort_order',
      interface: 'integer',
      uiSchema: { type: 'number', title: 'Sort Order', 'x-component': 'InputNumber' },
    },
    {
      type: 'boolean',
      name: 'read_only',
      interface: 'switch',
      uiSchema: { type: 'boolean', title: 'Read Only', 'x-component': 'Switch' },
    },
    {
      type: 'string',
      name: 'custom_label',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Custom Label', 'x-component': 'Input' },
    },
    {
      type: 'belongsTo',
      name: 'version',
      collectionName: 'bw_workflow_ui_config',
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

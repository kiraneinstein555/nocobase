/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_master_parallel_group',
  title: 'Parallel Groups',
  fields: [
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Parallel Block Name', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'negative_flow_rule',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Negative Flow Rule',
        'x-component': 'Select',
        enum: [
          { label: 'SINGLE', value: 'SINGLE' },
          { label: 'ALL', value: 'ALL' },
        ],
      },
    },
    {
      type: 'belongsTo',
      name: 'version',
      collectionName: 'bw_master_parallel_group',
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
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

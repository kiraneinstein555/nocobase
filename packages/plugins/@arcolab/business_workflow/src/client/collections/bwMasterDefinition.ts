/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_master_definition',
  title: 'Workflow Master Definitions',
  fields: [
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Name', 'x-component': 'Input', required: true },
    },
    {
      type: 'string',
      name: 'code',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Code', 'x-component': 'Input', required: true },
    },
    {
      type: 'text',
      name: 'description',
      interface: 'textarea',
      uiSchema: { type: 'string', title: 'Description', 'x-component': 'Input.TextArea' },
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
          { label: 'Draft', value: 'draft' },
          { label: 'Active', value: 'active' },
          { label: 'Retired', value: 'retired' },
        ],
      },
    },
    {
      type: 'uuid',
      name: 'created_by',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Created By', 'x-component': 'Input' },
    },
  ],
};

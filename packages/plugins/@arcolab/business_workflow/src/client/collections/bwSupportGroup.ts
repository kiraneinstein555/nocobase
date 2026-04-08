/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_support_group',
  title: 'Workflow Groups',
  fields: [
    {
      type: 'string',
      name: 'name',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Group Name', 'x-component': 'Input', required: true },
    },
    {
      type: 'text',
      name: 'description',
      interface: 'textarea',
      uiSchema: { type: 'string', title: 'Description', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'json',
      name: 'isa95_scope',
      interface: 'json',
      uiSchema: { type: 'string', title: 'ISA-95 Scope', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'json',
      name: 'designation_rule',
      interface: 'json',
      uiSchema: { type: 'string', title: 'Designation Rule', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'hasMany',
      name: 'members',
      target: 'bw_support_group_user',
      foreignKey: 'group_id',
      interface: 'o2m',
      uiSchema: {
        type: 'array',
        title: 'Members',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: true },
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

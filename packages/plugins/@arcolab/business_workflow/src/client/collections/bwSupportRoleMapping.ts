/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_support_role_mapping',
  title: 'Role & ISA-95 Mapping',
  fields: [
    {
      type: 'belongsTo',
      name: 'user',
      collectionName: 'bw_support_role_mapping',
      target: 'users',
      foreignKey: 'user_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'User',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
      },
    },
    {
      type: 'string',
      name: 'designation',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Designation', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'location',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Location', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'isa95_node',
      interface: 'input',
      uiSchema: { type: 'string', title: 'ISA-95 Node', 'x-component': 'Input' },
    },
    {
      type: 'date',
      name: 'created_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

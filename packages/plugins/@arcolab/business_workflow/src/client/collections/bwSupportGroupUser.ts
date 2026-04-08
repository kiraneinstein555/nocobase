/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_support_group_user',
  title: 'Group User Mapping',
  fields: [
    {
      type: 'belongsTo',
      name: 'group',
      collectionName: 'bw_support_group_user',
      target: 'bw_support_group',
      foreignKey: 'group_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Group',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
        required: true,
      },
    },
    {
      type: 'belongsTo',
      name: 'user',
      collectionName: 'bw_support_group_user',
      target: 'users',
      foreignKey: 'user_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'User',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
        required: true,
      },
    },
    {
      type: 'string',
      name: 'job_type',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Job Type',
        'x-component': 'Select',
        enum: [
          { label: 'Reminder', value: 'reminder' },
          { label: 'Escalation', value: 'escalation' },
          { label: 'Auto Transition', value: 'auto_transition' },
        ],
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

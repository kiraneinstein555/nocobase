/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_runtime_state_transition',
  title: 'State Transitions',
  fields: [
    {
      type: 'belongsTo',
      name: 'instance',
      collectionName: 'bw_runtime_state_transition',
      target: 'bw_runtime_instance',
      foreignKey: 'instance_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Instance',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'id', value: 'id' } },
      },
    },
    {
      type: 'uuid',
      name: 'from_state_id',
      interface: 'input',
      uiSchema: { type: 'string', title: 'From State ID', 'x-component': 'Input' },
    },
    {
      type: 'uuid',
      name: 'to_state_id',
      interface: 'input',
      uiSchema: { type: 'string', title: 'To State ID', 'x-component': 'Input' },
    },
    {
      type: 'uuid',
      name: 'user_id',
      interface: 'input',
      uiSchema: { type: 'string', title: 'User ID', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'trigger_type',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Trigger Type',
        'x-component': 'Select',
        enum: [
          { label: 'User', value: 'user' },
          { label: 'System', value: 'system' },
          { label: 'Rule', value: 'rule' },
        ],
      },
    },
    {
      type: 'text',
      name: 'comment',
      interface: 'textarea',
      uiSchema: { type: 'string', title: 'Comment', 'x-component': 'Input.TextArea' },
    },
  ],
};

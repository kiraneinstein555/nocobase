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
        'x-component-props': { multiple: false, fieldNames: { label: 'id', value: 'id' } },
      },
    },
    {
      type: 'uuid',
      name: 'state_id',
      interface: 'input',
      uiSchema: { type: 'string', title: 'State ID', 'x-component': 'Input' },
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
      type: 'uuid',
      name: 'return_state_id',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Return State ID', 'x-component': 'Input' },
    },
    {
      type: 'text',
      name: 'justification',
      interface: 'textarea',
      uiSchema: { type: 'string', title: 'Justification', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'uuid',
      name: 'created_by',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Created By', 'x-component': 'Input' },
    },
  ],
};

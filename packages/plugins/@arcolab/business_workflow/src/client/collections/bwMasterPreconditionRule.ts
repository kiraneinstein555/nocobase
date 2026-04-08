/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_master_precondition_rule',
  title: 'Precondition Rules',
  fields: [
    {
      type: 'string',
      name: 'rule_type',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Rule Type',
        'x-component': 'Select',
        enum: [
          { label: 'Mandatory Field', value: 'mandatory_field' },
          { label: 'Business Rule', value: 'business_rule' },
          { label: 'Deviation Resolved', value: 'deviation_resolved' },
        ],
      },
    },
    {
      type: 'json',
      name: 'rule_expression',
      interface: 'json',
      uiSchema: { type: 'string', title: 'Expression', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'belongsTo',
      name: 'state',
      collectionName: 'bw_master_precondition_rule',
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
      type: 'date',
      name: 'created_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

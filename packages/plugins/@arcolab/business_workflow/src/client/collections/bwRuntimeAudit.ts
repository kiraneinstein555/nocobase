/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_runtime_audit',
  title: 'Audit Trail',
  fields: [
    {
      type: 'belongsTo',
      name: 'instance',
      collectionName: 'bw_runtime_audit',
      target: 'bw_runtime_instance',
      foreignKey: 'instance_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Instance',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'collection_name', value: 'id' } },
      },
    },
    {
      type: 'datetime',
      name: 'timestamp',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'Timestamp',
        'x-component': 'DatePicker',
        'x-component-props': { showTime: true },
      },
    },
    {
      type: 'belongsTo',
      name: 'user',
      collectionName: 'bw_runtime_audit',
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
      name: 'event_type',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Event Type', 'x-component': 'Input' },
    },
    {
      type: 'json',
      name: 'details',
      interface: 'json',
      uiSchema: { type: 'string', title: 'Details', 'x-component': 'Input.TextArea' },
    },
    {
      type: 'string',
      name: 'esign_hash',
      interface: 'input',
      uiSchema: { type: 'string', title: 'E-Sign Hash', 'x-component': 'Input' },
    },
  ],
};

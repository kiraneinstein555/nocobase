/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_master_signature_requirement',
  title: 'Signature Requirements',
  fields: [
    {
      type: 'string',
      name: 'signature_type',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Signature Type',
        'x-component': 'Select',
        enum: [
          { label: 'Approve', value: 'approve' },
          { label: 'Reject', value: 'reject' },
          { label: 'Cancel', value: 'cancel' },
          { label: 'Exception', value: 'exception' },
        ],
      },
    },
    {
      type: 'boolean',
      name: 'reason_required',
      interface: 'checkbox',
      uiSchema: { type: 'boolean', title: 'Reason Required', 'x-component': 'Checkbox' },
    },
    {
      type: 'belongsTo',
      name: 'state',
      collectionName: 'bw_master_signature_requirement',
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
      type: 'belongsTo',
      name: 'version',
      collectionName: 'bw_master_signature_requirement',
      target: 'bw_master_version',
      foreignKey: 'version_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Version',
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

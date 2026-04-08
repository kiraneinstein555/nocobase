/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_master_notification_rule',
  title: 'Notification Rules',
  fields: [
    {
      type: 'string',
      name: 'event_type',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Event Type',
        'x-component': 'Select',
        enum: [
          { label: 'On Entry', value: 'onEntry' },
          { label: 'On Exit', value: 'onExit' },
          { label: 'Reject', value: 'reject' },
          { label: 'Cancel', value: 'cancel' },
          { label: 'Exception', value: 'exception' },
          { label: 'Revert', value: 'revert' },
          { label: 'Lock', value: 'lock' },
          { label: 'Unlock', value: 'unlock' },
        ],
      },
    },
    {
      type: 'belongsTo',
      name: 'state',
      collectionName: 'bw_master_notification_rule',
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
      collectionName: 'bw_master_notification_rule',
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
      type: 'uuid',
      name: 'template_id',
      interface: 'input',
      uiSchema: { type: 'string', title: 'Notification Template', 'x-component': 'Input' },
    },
    {
      type: 'date',
      name: 'created_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

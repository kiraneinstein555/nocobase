/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_support_timer_job',
  title: 'Workflow Timer Jobs',
  fields: [
    {
      type: 'belongsTo',
      name: 'instance',
      collectionName: 'bw_support_timer_job',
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
      type: 'belongsTo',
      name: 'state',
      collectionName: 'bw_support_timer_job',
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
      type: 'datetime',
      name: 'trigger_at',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'Trigger At',
        'x-component': 'DatePicker',
        'x-component-props': { showTime: true },
      },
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
          { label: 'Scheduled', value: 'scheduled' },
          { label: 'Executed', value: 'executed' },
          { label: 'Cancelled', value: 'cancelled' },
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

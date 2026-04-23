/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_runtime_instance',
  title: 'Workflow Instances',
  fields: [
    {
      type: 'string',
      name: 'collection_name',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Collection Name',
        'x-component': 'CollectionNameSelect',
      },
    },
    {
      type: 'string',
      name: 'record_id',
      interface: 'input',
      uiSchema: {
        type: 'string',
        title: 'Record ID',
        'x-component': 'Input',
        'x-read-pretty': true,
        'x-component-props': { placeholder: 'Auto-generated' },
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
          { label: 'In Progress', value: 'in_progress' },
          { label: 'Approved', value: 'approved' },
          { label: 'Rejected', value: 'rejected' },
          { label: 'Cancelled', value: 'cancelled' },
          { label: 'Exception', value: 'exception' },
        ],
      },
    },
    {
      type: 'string',
      name: 'mode',
      interface: 'select',
      uiSchema: {
        type: 'string',
        title: 'Mode',
        'x-component': 'Select',
        enum: [
          { label: 'Dry Run', value: 'dry_run' },
          { label: 'Enforced', value: 'enforced' },
        ],
      },
    },
    {
      type: 'belongsTo',
      name: 'definition',
      collectionName: 'bw_runtime_instance',
      target: 'bw_master_definition',
      foreignKey: 'definition_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Definition',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'version',
      collectionName: 'bw_runtime_instance',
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
      type: 'belongsTo',
      name: 'currentState',
      collectionName: 'bw_runtime_instance',
      target: 'bw_master_state',
      foreignKey: 'current_state_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Current State',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'startedByUser',
      collectionName: 'bw_runtime_instance',
      target: 'users',
      foreignKey: 'started_by',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Started By',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
      },
    },
    {
      type: 'datetime',
      name: 'started_at',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'Started At',
        'x-component': 'DatePicker',
        'x-component-props': { showTime: true },
      },
    },
    {
      type: 'datetime',
      name: 'ended_at',
      interface: 'datetime',
      uiSchema: {
        type: 'string',
        title: 'Ended At',
        'x-component': 'DatePicker',
        'x-component-props': { showTime: true },
      },
    },
    {
      type: 'boolean',
      name: 'is_locked',
      interface: 'switch',
      uiSchema: {
        type: 'boolean',
        title: 'Locked',
        'x-component': 'Switch',
      },
    },
    {
      type: 'belongsTo',
      name: 'assignedGroup',
      collectionName: 'bw_runtime_instance',
      target: 'bw_support_group',
      foreignKey: 'assigned_group_id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Assigned Group',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'assignedTo',
      collectionName: 'bw_runtime_instance',
      target: 'users',
      foreignKey: 'assigned_to',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Assigned To',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
      },
    },
    {
      type: 'date',
      name: 'created_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Created At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
    {
      type: 'date',
      name: 'updated_at',
      interface: 'datetime',
      uiSchema: { type: 'string', title: 'Updated At', 'x-component': 'DatePicker', 'x-read-pretty': true },
    },
  ],
};

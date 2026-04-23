/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineCollection } from '@nocobase/database';

export default defineCollection({
  name: 'bw_runtime_instance',
  title: 'Workflow Instances',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'collection_name',
      interface: 'input',
      uiSchema: { title: 'Collection Name' },
    },
    {
      type: 'string',
      name: 'record_id',
      interface: 'input',
      uiSchema: { title: 'Record ID' },
    },
    {
      type: 'string',
      name: 'status',
      interface: 'select',
      uiSchema: {
        title: 'Status',
        enum: ['in_progress', 'approved', 'rejected', 'cancelled', 'exception'],
      },
    },
    {
      type: 'string',
      name: 'mode',
      interface: 'select',
      uiSchema: { title: 'Mode', enum: ['dry_run', 'enforced'] },
    },
    {
      type: 'belongsTo',
      name: 'version',
      target: 'bw_master_version',
      foreignKey: 'version_id',
      targetKey: 'id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Version',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'version_number' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'definition',
      target: 'bw_master_definition',
      foreignKey: 'definition_id',
      targetKey: 'id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Definition',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'name' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'currentState',
      target: 'bw_master_state',
      foreignKey: 'current_state_id',
      targetKey: 'id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Current State',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'name' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'startedByUser',
      target: 'users',
      foreignKey: 'started_by',
      targetKey: 'id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Started By',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'nickname' } },
      },
    },
    {
      type: 'boolean',
      name: 'is_locked',
      interface: 'switch',
      defaultValue: false,
      uiSchema: { title: 'Locked' },
    },
    {
      type: 'belongsTo',
      name: 'assignedGroup',
      target: 'bw_support_group',
      foreignKey: 'assigned_group_id',
      targetKey: 'id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Assigned Group',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'name' } },
      },
    },
    {
      type: 'belongsTo',
      name: 'assignedTo',
      target: 'users',
      foreignKey: 'assigned_to',
      targetKey: 'id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Assigned To',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'nickname' } },
      },
    },
    { type: 'datetime', name: 'started_at' },
    { type: 'datetime', name: 'ended_at' },
    { type: 'date', name: 'created_at' },
    { type: 'date', name: 'updated_at' },
  ],
});

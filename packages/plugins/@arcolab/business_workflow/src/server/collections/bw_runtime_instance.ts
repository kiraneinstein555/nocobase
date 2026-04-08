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
    },
    {
      type: 'belongsTo',
      name: 'definition',
      target: 'bw_master_definition',
      foreignKey: 'definition_id',
    },
    {
      type: 'belongsTo',
      name: 'currentState',
      target: 'bw_master_state',
      foreignKey: 'current_state_id',
    },
    {
      type: 'belongsTo',
      name: 'startedByUser',
      target: 'users',
      foreignKey: 'started_by',
    },
    { type: 'datetime', name: 'started_at' },
    { type: 'datetime', name: 'ended_at' },
    { type: 'date', name: 'created_at' },
    { type: 'date', name: 'updated_at' },
  ],
});

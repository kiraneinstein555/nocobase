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
  name: 'bw_master_version',
  title: 'Workflow Versions',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'integer',
      name: 'version_number',
      interface: 'input-number',
      uiSchema: { title: 'Version Number', required: true },
    },
    {
      type: 'boolean',
      name: 'is_active',
      interface: 'switch',
      uiSchema: { title: 'Is Active' },
    },
    {
      type: 'json',
      name: 'config_snapshot',
      interface: 'json',
      uiSchema: { title: 'Config Snapshot' },
    },
    /**
     * The collection this version is attached to.
     * When set, new records in that collection auto-spawn a runtime instance.
     */
    {
      type: 'string',
      name: 'collection_name',
      interface: 'input',
      uiSchema: { title: 'Attached Collection' },
    },
    /**
     * Enforcement mode: dry_run = simulate only, enforced = live workflow.
     */
    {
      type: 'string',
      name: 'mode',
      interface: 'select',
      uiSchema: { title: 'Mode', enum: ['dry_run', 'enforced'] },
    },
    {
      type: 'belongsTo',
      name: 'definition',
      target: 'bw_master_definition',
      foreignKey: 'definition_id',
      interface: 'recordPicker',
      uiSchema: { title: 'Definition' },
    },
    {
      type: 'belongsTo',
      name: 'activatedByUser',
      target: 'users',
      foreignKey: 'activated_by',
    },
    { type: 'datetime', name: 'activated_at' },
    { type: 'date', name: 'created_at' },
    { type: 'date', name: 'updated_at' },
  ],
});

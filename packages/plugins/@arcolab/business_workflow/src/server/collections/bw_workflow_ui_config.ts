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
  name: 'bw_workflow_ui_config',
  title: 'Workflow UI Field Config',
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
      name: 'field_name',
      interface: 'input',
      uiSchema: { title: 'Field Name' },
    },
    {
      type: 'boolean',
      name: 'visible',
      interface: 'switch',
      defaultValue: true,
      uiSchema: { title: 'Visible' },
    },
    {
      type: 'integer',
      name: 'sort_order',
      interface: 'integer',
      defaultValue: 0,
      uiSchema: { title: 'Sort Order' },
    },
    {
      type: 'boolean',
      name: 'read_only',
      interface: 'switch',
      defaultValue: false,
      uiSchema: { title: 'Read Only' },
    },
    {
      type: 'string',
      name: 'custom_label',
      interface: 'input',
      uiSchema: { title: 'Custom Label' },
    },
    {
      type: 'belongsTo',
      name: 'version',
      target: 'bw_master_version',
      foreignKey: 'version_id',
      interface: 'recordPicker',
      uiSchema: { title: 'Workflow Version' },
    },
    { type: 'date', name: 'created_at' },
    { type: 'date', name: 'updated_at' },
  ],
});

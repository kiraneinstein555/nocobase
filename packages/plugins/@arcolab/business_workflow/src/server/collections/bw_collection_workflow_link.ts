/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { defineCollection } from '@nocobase/database';

/**
 * bw_collection_workflow_link
 *
 * Stores the explicit "this collection is governed by THIS definition" mapping
 * created when an admin adds a "Business Workflow" field to a collection via
 * Collection Manager → Add Field → Advanced → Business Workflow.
 *
 * This is the single source of truth for definition-based binding.
 * It survives server restarts and does NOT depend on runtime instances.
 */
export default defineCollection({
  name: 'bw_collection_workflow_link',
  title: 'Collection Workflow Links',
  fields: [
    { type: 'string', name: 'id', primaryKey: true },
    {
      type: 'string',
      name: 'collection_name',
      unique: true,
      interface: 'input',
      uiSchema: { title: 'Collection Name', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'definition_id',
      interface: 'input',
      uiSchema: { title: 'Definition ID', 'x-component': 'Input' },
    },
    {
      type: 'string',
      name: 'active_version_id',
      interface: 'input',
      uiSchema: { title: 'Active Version ID', 'x-component': 'Input' },
    },
  ],
});

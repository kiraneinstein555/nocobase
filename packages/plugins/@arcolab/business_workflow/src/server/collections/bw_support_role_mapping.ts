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
  name: 'bw_support_role_mapping',
  title: 'Role & ISA-95 Mapping',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'belongsTo',
      name: 'user',
      target: 'users',
      foreignKey: 'user_id',
    },
    { type: 'string', name: 'designation' },
    { type: 'string', name: 'location' },
    { type: 'string', name: 'isa95_node' },
    { type: 'date', name: 'created_at' },
  ],
});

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
  name: 'bw_runtime_audit',
  title: 'Audit Trail',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'belongsTo',
      name: 'instance',
      target: 'bw_runtime_instance',
      foreignKey: 'instance_id',
    },
    { type: 'datetime', name: 'timestamp' },
    {
      type: 'belongsTo',
      name: 'user',
      target: 'users',
      foreignKey: 'user_id',
    },
    { type: 'string', name: 'event_type' },
    { type: 'json', name: 'details' },
    { type: 'string', name: 'esign_hash' },
  ],
});

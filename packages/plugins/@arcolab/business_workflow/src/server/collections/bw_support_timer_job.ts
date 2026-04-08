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
  name: 'bw_support_timer_job',
  title: 'Workflow Timer Jobs',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'belongsTo',
      name: 'instance',
      target: 'bw_runtime_instance',
      foreignKey: 'instance_id',
    },
    {
      type: 'belongsTo',
      name: 'state',
      target: 'bw_master_state',
      foreignKey: 'state_id',
    },
    {
      type: 'string',
      name: 'job_type',
      interface: 'select',
      uiSchema: { title: 'Job Type', enum: ['reminder', 'escalation', 'auto_transition'] },
    },
    { type: 'datetime', name: 'trigger_at' },
    {
      type: 'string',
      name: 'status',
      interface: 'select',
      uiSchema: { title: 'Status', enum: ['scheduled', 'executed', 'cancelled'] },
    },
    { type: 'date', name: 'created_at' },
  ],
});

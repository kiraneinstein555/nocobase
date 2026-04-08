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
  name: 'bw_master_notification_rule',
  title: 'Notification Rules',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'event_type',
      interface: 'select',
      uiSchema: {
        title: 'Event Type',
        enum: ['onEntry', 'onExit', 'reject', 'cancel', 'exception', 'revert', 'lock', 'unlock'],
      },
    },
    {
      type: 'belongsTo',
      name: 'state',
      target: 'bw_master_state',
      foreignKey: 'state_id',
      interface: 'recordPicker',
      uiSchema: { title: 'State' },
    },
    {
      type: 'belongsTo',
      name: 'version',
      target: 'bw_master_version',
      foreignKey: 'version_id',
      interface: 'recordPicker',
      uiSchema: { title: 'Version' },
    },
    {
      type: 'uuid',
      name: 'template_id',
      interface: 'input',
      uiSchema: { title: 'Notification Template' },
    },
    { type: 'date', name: 'created_at' },
  ],
});

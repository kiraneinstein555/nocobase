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
  name: 'bw_master_signature_requirement',
  title: 'Signature Requirements',
  fields: [
    { type: 'uuid', name: 'id', primaryKey: true, autoFill: true },
    {
      type: 'string',
      name: 'signature_type',
      interface: 'select',
      uiSchema: {
        title: 'Signature Type',
        enum: ['approve', 'reject', 'cancel', 'exception'],
      },
    },
    {
      type: 'boolean',
      name: 'reason_required',
      interface: 'switch',
      uiSchema: { title: 'Reason Required' },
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
    { type: 'date', name: 'created_at' },
  ],
});

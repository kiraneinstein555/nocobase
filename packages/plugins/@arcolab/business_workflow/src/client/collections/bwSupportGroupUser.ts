/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

export default {
  name: 'bw_support_group_user',
  title: 'Group User Mapping',
  fields: [
    {
      type: 'belongsTo',
      name: 'group',
      collectionName: 'bw_support_group_user',
      target: 'bw_support_group',
      foreignKey: 'groupId',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Group',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'name', value: 'id' } },
        required: true,
      },
    },
    {
      type: 'belongsTo',
      name: 'user',
      collectionName: 'bw_support_group_user',
      target: 'users',
      foreignKey: 'userId',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'User',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { label: 'nickname', value: 'id' } },
        required: true,
      },
    },
  ],
};

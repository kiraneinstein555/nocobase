/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { ISchema } from '@formily/react';
import { uid } from '@formily/shared';

export interface CrudField {
  name: string;
  title: string;
  width?: number;
  showInTable?: boolean;
  showInForm?: boolean;
  isAssociation?: boolean;
}

export function getCreateFormUid(collection: string): string {
  return `bw-${collection}-create-form`;
}

export function getEditFormUid(collection: string): string {
  return `bw-${collection}-edit-form`;
}

export function createCrudSchema(collection: string, fields: CrudField[]): ISchema {
  const tableFields = fields.filter((f) => f.showInTable !== false);

  // Collect association field names that are visible in the table (need server-side appends)
  const appends = fields.filter((f) => f.isAssociation && f.showInTable !== false).map((f) => f.name);

  const columnProperties: Record<string, any> = {};
  tableFields.forEach((field) => {
    columnProperties[`column_${field.name}`] = {
      type: 'void',
      title: field.title,
      'x-decorator': 'TableV2.Column.Decorator',
      'x-component': 'TableV2.Column',
      'x-component-props': { width: field.width || 150 },
      properties: {
        [field.name]: {
          type: 'string',
          'x-component': 'CollectionField',
          'x-read-pretty': true,
          'x-collection-field': `${collection}.${field.name}`,
        },
      },
    };
  });

  columnProperties.column_actions = {
    type: 'void',
    title: "{{ t('Actions') }}",
    'x-decorator': 'TableV2.Column.ActionBar',
    'x-component': 'TableV2.Column',
    'x-component-props': { width: 160, fixed: 'right' },
    properties: {
      actions: {
        type: 'void',
        'x-component': 'Space',
        'x-component-props': { split: '|' },
        properties: {
          edit: {
            type: 'void',
            title: "{{ t('Edit') }}",
            'x-component': 'Action.Link',
            'x-component-props': { type: 'primary' },
            properties: {
              drawer: {
                type: 'void',
                title: "{{ t('Edit') }}",
                'x-component': 'Action.Drawer',
                properties: {
                  form: {
                    type: 'void',
                    'x-component': 'EditForm',
                  },
                },
              },
            },
          },
          delete: {
            type: 'void',
            title: "{{ t('Delete') }}",
            'x-component': 'Action.Link',
            'x-use-component-props': 'useDestroyActionProps',
            'x-component-props': {
              confirm: {
                title: "{{ t('Delete record') }}",
                content: "{{ t('Are you sure you want to delete it?') }}",
              },
            },
          },
        },
      },
    },
  };

  return {
    type: 'void',
    name: uid(),
    'x-component': 'CardItem',
    'x-component-props': { heightMode: 'fullHeight' },
    'x-decorator': 'TableBlockProvider',
    'x-decorator-props': {
      collection,
      dataSource: 'main',
      action: 'list',
      rowKey: 'id',
      params: { pageSize: 20, sort: ['-createdAt'], ...(appends.length ? { appends } : {}) },
      showIndex: true,
      dragSort: false,
    },
    'x-use-decorator-props': 'useTableBlockDecoratorProps',
    properties: {
      actions: {
        type: 'void',
        'x-component': 'ActionBar',
        'x-component-props': { style: { marginBottom: 'var(--nb-spacing)' } },
        properties: {
          filter: {
            type: 'void',
            'x-component': 'FilterAction',
            'x-align': 'left',
          },
          refresh: {
            title: "{{ t('Refresh') }}",
            'x-action': 'refresh',
            'x-component': 'Action',
            'x-use-component-props': 'useRefreshActionProps',
            'x-component-props': { icon: 'ReloadOutlined' },
          },
          destroy: {
            type: 'void',
            title: "{{ t('Delete') }}",
            'x-action': 'bulkDestroy',
            'x-component': 'Action',
            'x-use-component-props': 'useBulkDestroyActionProps',
            'x-component-props': {
              icon: 'DeleteOutlined',
              confirm: {
                title: "{{ t('Delete record') }}",
                content: "{{ t('Are you sure you want to delete it?') }}",
              },
            },
          },
          create: {
            type: 'void',
            title: "{{ t('Add new') }}",
            'x-component': 'Action',
            'x-component-props': { type: 'primary', icon: 'PlusOutlined' },
            'x-align': 'right',
            properties: {
              drawer: {
                type: 'void',
                title: "{{ t('Add new') }}",
                'x-component': 'Action.Drawer',
                properties: {
                  form: {
                    type: 'void',
                    'x-component': 'CreateForm',
                  },
                },
              },
            },
          },
        },
      },
      table: {
        type: 'array',
        'x-uid': 'input',
        'x-component': 'TableV2',
        'x-use-component-props': 'useTableBlockProps',
        'x-component-props': {
          rowKey: 'id',
          rowSelection: { type: 'checkbox' },
        },
        properties: columnProperties,
      },
    },
  };
}

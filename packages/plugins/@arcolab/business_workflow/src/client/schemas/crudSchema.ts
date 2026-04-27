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

export interface CrudSchemaOptions {
  hasDetailPanel?: boolean;
}

function buildInlineFormGrid(collection: string, fields: CrudField[]): Record<string, any> {
  const formFields = fields.filter((f) => f.showInForm !== false);
  const gridRows: Record<string, any> = {};
  for (const field of formFields) {
    gridRows[`row_${field.name}`] = {
      type: 'void',
      'x-component': 'Grid.Row',
      properties: {
        [`col_${field.name}`]: {
          type: 'void',
          'x-component': 'Grid.Col',
          properties: {
            [field.name]: {
              type: 'string',
              title: field.title,
              'x-decorator': 'FormItem',
              'x-component': 'CollectionField',
              'x-component-props': {},
              'x-collection-field': `${collection}.${field.name}`,
            },
          },
        },
      },
    };
  }
  return gridRows;
}

function buildInlineForm(collection: string, fields: CrudField[], mode: 'create' | 'edit'): Record<string, any> {
  return {
    formBlock: {
      type: 'void',
      'x-decorator': 'FormV2',
      ...(mode === 'edit'
        ? { 'x-use-decorator-props': 'useEditFormProps' }
        : { 'x-use-decorator-props': 'useCreateFormProps' }),
      properties: {
        grid: {
          type: 'void',
          'x-component': 'Grid',
          properties: buildInlineFormGrid(collection, fields),
        },
        footer: {
          type: 'void',
          'x-component': 'Action.Drawer.FootBar',
          properties: {
            cancel: {
              title: '{{ t("Cancel") }}',
              'x-component': 'Action',
              'x-use-component-props': 'useCancelActionProps',
            },
            submit: {
              title: '{{ t("Submit") }}',
              'x-component': 'Action',
              'x-component-props': { type: 'primary', htmlType: 'submit' },
              'x-use-component-props': 'useSubmitActionProps',
            },
          },
        },
      },
    },
  };
}

export function createCrudSchema(collection: string, fields: CrudField[], options?: CrudSchemaOptions): ISchema {
  const tableFields = fields.filter((f) => f.showInTable !== false);
  const appends = fields.filter((f) => f.isAssociation).map((f) => f.name);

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
                'x-component-props': options?.hasDetailPanel ? { width: 800 } : {},
                properties: {
                  ...buildInlineForm(collection, fields, 'edit'),
                  ...(options?.hasDetailPanel
                    ? {
                        detailPanel: {
                          type: 'void',
                          'x-component': 'DetailPanel',
                        },
                      }
                    : {}),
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
          viewWorkflow: {
            type: 'void',
            title: 'View Workflow',
            'x-component': 'WorkflowRowAction',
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
      action: 'list',
      rowKey: 'id',
      params: { pageSize: 20, sort: ['-createdAt'], appends },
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
                'x-component-props': options?.hasDetailPanel ? { width: 800 } : {},
                properties: {
                  ...buildInlineForm(collection, fields, 'create'),
                  ...(options?.hasDetailPanel
                    ? {
                        detailPanel: {
                          type: 'void',
                          'x-component': 'DetailPanel',
                        },
                      }
                    : {}),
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

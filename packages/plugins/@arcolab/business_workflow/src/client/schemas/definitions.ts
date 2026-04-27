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

export const definitionsSchema: ISchema = {
  type: 'void',
  name: uid(),
  'x-decorator': 'TableBlockProvider',
  'x-decorator-props': {
    collection: 'bw_master_definition',
    action: 'list',
    params: {
      pageSize: 20,
      sort: ['-createdAt'],
    },
    showIndex: true,
    dragSort: false,
  },
  properties: {
    actions: {
      type: 'void',
      'x-component': 'ActionBar',
      'x-component-props': {
        style: { marginBottom: 16 },
      },
      properties: {
        filter: {
          type: 'object',
          title: "{{ t('Filter') }}",
          'x-action': 'filter',
          'x-component': 'Filter.Action',
          'x-use-component-props': 'useFilterActionProps',
          'x-component-props': {
            icon: 'FilterOutlined',
          },
          'x-align': 'left',
        },
        refresh: {
          title: "{{ t('Refresh') }}",
          'x-action': 'refresh',
          'x-component': 'Action',
          'x-use-component-props': 'useRefreshActionProps',
          'x-component-props': {
            icon: 'ReloadOutlined',
          },
        },
        delete: {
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
          'x-component-props': {
            type: 'primary',
            icon: 'PlusOutlined',
          },
          'x-align': 'right',
          properties: {
            drawer: {
              type: 'void',
              title: "{{ t('Add new') }}",
              'x-component': 'Action.Drawer',
              'x-decorator': 'FormV2',
              'x-use-decorator-props': 'useCreateFormProps',
              properties: {
                name: {
                  type: 'string',
                  'x-decorator': 'FormItem',
                  'x-component': 'CollectionField',
                },
                code: {
                  type: 'string',
                  'x-decorator': 'FormItem',
                  'x-component': 'CollectionField',
                },
                description: {
                  type: 'string',
                  'x-decorator': 'FormItem',
                  'x-component': 'CollectionField',
                },
                status: {
                  type: 'string',
                  'x-decorator': 'FormItem',
                  'x-component': 'CollectionField',
                },
                footer: {
                  type: 'void',
                  'x-component': 'Action.Drawer.Footer',
                  properties: {
                    cancel: {
                      title: "{{ t('Cancel') }}",
                      'x-component': 'Action',
                      'x-use-component-props': 'useCancelActionProps',
                    },
                    submit: {
                      title: "{{ t('Submit') }}",
                      'x-component': 'Action',
                      'x-component-props': { type: 'primary' },
                      'x-use-component-props': 'useCreateActionProps',
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    table: {
      type: 'array',
      'x-component': 'TableV2',
      'x-use-component-props': 'useTableBlockProps',
      'x-component-props': {
        rowKey: 'id',
        rowSelection: { type: 'checkbox' },
      },
      properties: {
        column_name: {
          type: 'void',
          title: 'Name',
          'x-component': 'TableV2.Column',
          'x-component-props': { width: 150 },
          properties: {
            name: {
              type: 'string',
              'x-component': 'CollectionField',
              'x-read-pretty': true,
            },
          },
        },
        column_code: {
          type: 'void',
          title: 'Code',
          'x-component': 'TableV2.Column',
          'x-component-props': { width: 150 },
          properties: {
            code: {
              type: 'string',
              'x-component': 'CollectionField',
              'x-read-pretty': true,
            },
          },
        },
        column_description: {
          type: 'void',
          title: 'Description',
          'x-component': 'TableV2.Column',
          'x-component-props': { width: 200 },
          properties: {
            description: {
              type: 'string',
              'x-component': 'CollectionField',
              'x-read-pretty': true,
            },
          },
        },
        column_status: {
          type: 'void',
          title: 'Status',
          'x-component': 'TableV2.Column',
          'x-component-props': { width: 120 },
          properties: {
            status: {
              type: 'string',
              'x-component': 'CollectionField',
              'x-read-pretty': true,
            },
          },
        },
        column_createdAt: {
          type: 'void',
          title: 'Created At',
          'x-component': 'TableV2.Column',
          'x-component-props': { width: 160 },
          properties: {
            createdAt: {
              type: 'string',
              'x-component': 'CollectionField',
              'x-read-pretty': true,
            },
          },
        },
        column_actions: {
          type: 'void',
          title: "{{ t('Actions') }}",
          'x-component': 'TableV2.Column',
          'x-component-props': { width: 160, fixed: 'right' },
          properties: {
            edit: {
              type: 'void',
              title: "{{ t('Edit') }}",
              'x-component': 'Action.Link',
              'x-component-props': { openMode: 'drawer' },
              properties: {
                drawer: {
                  type: 'void',
                  title: "{{ t('Edit') }}",
                  'x-component': 'Action.Drawer',
                  'x-decorator': 'FormV2',
                  'x-use-decorator-props': 'useEditFormProps',
                  properties: {
                    name: {
                      type: 'string',
                      'x-decorator': 'FormItem',
                      'x-component': 'CollectionField',
                    },
                    code: {
                      type: 'string',
                      'x-decorator': 'FormItem',
                      'x-component': 'CollectionField',
                    },
                    description: {
                      type: 'string',
                      'x-decorator': 'FormItem',
                      'x-component': 'CollectionField',
                    },
                    status: {
                      type: 'string',
                      'x-decorator': 'FormItem',
                      'x-component': 'CollectionField',
                    },
                    footer: {
                      type: 'void',
                      'x-component': 'Action.Drawer.Footer',
                      properties: {
                        cancel: {
                          title: "{{ t('Cancel') }}",
                          'x-component': 'Action',
                          'x-use-component-props': 'useCancelActionProps',
                        },
                        submit: {
                          title: "{{ t('Submit') }}",
                          'x-component': 'Action',
                          'x-component-props': { type: 'primary' },
                          'x-use-component-props': 'useUpdateActionProps',
                        },
                      },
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
                danger: true,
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
    },
  },
};

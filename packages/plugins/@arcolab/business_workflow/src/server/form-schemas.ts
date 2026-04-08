/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * Generates full form UI schemas stored in uiSchemas table.
 * Each schema includes FormBlockProvider → FormV2 → Grid + Footer,
 * matching the exact pattern from @nocobase/plugin-users.
 */

interface FieldDef {
  name: string;
  type?: string;
  required?: boolean;
}

function buildGridFields(collection: string, fields: FieldDef[]): Record<string, any> {
  const properties: Record<string, any> = {};
  for (const field of fields) {
    properties[field.name] = {
      type: 'void',
      'x-component': 'Grid.Row',
      properties: {
        col: {
          type: 'void',
          'x-component': 'Grid.Col',
          properties: {
            [field.name]: {
              type: 'string',
              ...(field.required ? { required: true } : {}),
              'x-toolbar': 'FormItemSchemaToolbar',
              'x-settings': 'fieldSettings:FormItem',
              'x-component': 'CollectionField',
              'x-decorator': 'FormItem',
              'x-component-props': {},
              'x-collection-field': `${collection}.${field.name}`,
            },
          },
        },
      },
    };
  }
  return properties;
}

function buildCreateFormSchema(uid: string, collection: string, fields: FieldDef[]) {
  return {
    type: 'void',
    'x-uid': uid,
    properties: {
      form: {
        type: 'void',
        'x-decorator': 'FormBlockProvider',
        'x-decorator-props': {
          collection,
          dataSource: 'main',
        },
        'x-use-decorator-props': 'useCreateFormBlockDecoratorProps',
        properties: {
          create: {
            type: 'void',
            'x-component': 'FormV2',
            'x-use-component-props': 'useCreateFormBlockProps',
            properties: {
              grid: {
                type: 'void',
                'x-component': 'Grid',
                'x-initializer': 'form:configureFields',
                properties: buildGridFields(collection, fields),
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
                    'x-use-component-props': 'useCreateActionProps',
                  },
                },
              },
            },
          },
        },
      },
    },
  };
}

function buildEditFormSchema(uid: string, collection: string, fields: FieldDef[]) {
  return {
    type: 'void',
    'x-uid': uid,
    properties: {
      form: {
        type: 'void',
        'x-decorator': 'FormBlockProvider',
        'x-decorator-props': {
          collection,
          dataSource: 'main',
          action: 'get',
        },
        'x-use-decorator-props': 'useEditFormBlockDecoratorProps',
        properties: {
          edit: {
            type: 'void',
            'x-component': 'FormV2',
            'x-use-component-props': 'useEditFormBlockProps',
            properties: {
              grid: {
                type: 'void',
                'x-component': 'Grid',
                'x-initializer': 'form:configureFields',
                properties: buildGridFields(collection, fields),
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
                    'x-use-component-props': 'useUpdateActionProps',
                  },
                },
              },
            },
          },
        },
      },
    },
  };
}

/**
 * All collection form definitions.
 * Each entry: [collectionName, fields[]]
 * Fields that should show in create/edit forms.
 */
const COLLECTION_FORM_DEFS: Array<{ collection: string; fields: FieldDef[] }> = [
  {
    collection: 'bw_master_definition',
    fields: [
      { name: 'name', required: true },
      { name: 'code', required: true },
      { name: 'description' },
      { name: 'status' },
      { name: 'createdByUser' },
    ],
  },
  {
    collection: 'bw_master_version',
    fields: [
      { name: 'definition' },
      { name: 'version_number', required: true },
      { name: 'is_active' },
      { name: 'config_snapshot' },
      { name: 'activatedByUser' },
      { name: 'activated_at' },
    ],
  },
  {
    collection: 'bw_master_state',
    fields: [
      { name: 'version' },
      { name: 'name', required: true },
      { name: 'code', required: true },
      { name: 'sequence' },
      { name: 'is_start' },
      { name: 'is_end' },
      { name: 'assigned_group' },
      { name: 'comment_rule' },
      { name: 'parallelGroup' },
      { name: 'permissions' },
    ],
  },
  {
    collection: 'bw_master_parallel_group',
    fields: [{ name: 'version' }, { name: 'name' }, { name: 'negative_flow_rule' }],
  },
  {
    collection: 'bw_master_notification_rule',
    fields: [{ name: 'version' }, { name: 'state' }, { name: 'event_type' }, { name: 'template_id' }],
  },
  {
    collection: 'bw_master_precondition_rule',
    fields: [{ name: 'state' }, { name: 'rule_type' }, { name: 'rule_expression' }],
  },
  {
    collection: 'bw_master_signature_requirement',
    fields: [{ name: 'version' }, { name: 'state' }, { name: 'signature_type' }, { name: 'reason_required' }],
  },
  {
    collection: 'bw_runtime_instance',
    fields: [
      { name: 'definition' },
      { name: 'version' },
      { name: 'collection_name' },
      { name: 'record_id' },
      { name: 'currentState' },
      { name: 'status' },
      { name: 'mode' },
      { name: 'startedByUser' },
      { name: 'started_at' },
      { name: 'ended_at' },
    ],
  },
  {
    collection: 'bw_runtime_task',
    fields: [
      { name: 'instance' },
      { name: 'state' },
      { name: 'assigned_group' },
      { name: 'assignee' },
      { name: 'status' },
      { name: 'opened_at' },
      { name: 'closed_at' },
    ],
  },
  {
    collection: 'bw_runtime_state_transition',
    fields: [
      { name: 'instance' },
      { name: 'fromState' },
      { name: 'toState' },
      { name: 'user' },
      { name: 'trigger_type' },
      { name: 'comment' },
    ],
  },
  {
    collection: 'bw_runtime_exception',
    fields: [
      { name: 'instance' },
      { name: 'state' },
      { name: 'deviation_fields' },
      { name: 'decision' },
      { name: 'returnState' },
      { name: 'justification' },
      { name: 'creator' },
    ],
  },
  {
    collection: 'bw_runtime_audit',
    fields: [
      { name: 'instance' },
      { name: 'event_type' },
      { name: 'timestamp' },
      { name: 'user' },
      { name: 'details' },
      { name: 'esign_hash' },
    ],
  },
  {
    collection: 'bw_runtime_delegation',
    fields: [
      { name: 'task' },
      { name: 'delegator' },
      { name: 'delegate' },
      { name: 'start_at' },
      { name: 'end_at' },
      { name: 'reason' },
    ],
  },
  {
    collection: 'bw_support_group',
    fields: [
      { name: 'name', required: true },
      { name: 'description' },
      { name: 'isa95_scope' },
      { name: 'designation_rule' },
    ],
  },
  {
    collection: 'bw_support_role_mapping',
    fields: [{ name: 'user' }, { name: 'designation' }, { name: 'location' }, { name: 'isa95_node' }],
  },
  {
    collection: 'bw_support_timer_job',
    fields: [{ name: 'instance' }, { name: 'state' }, { name: 'job_type' }, { name: 'trigger_at' }, { name: 'status' }],
  },
  {
    collection: 'bw_support_group_user',
    fields: [{ name: 'group' }, { name: 'user' }, { name: 'job_type' }],
  },
];

export function getCreateFormUid(collection: string): string {
  return `bw-${collection}-create-form`;
}

export function getEditFormUid(collection: string): string {
  return `bw-${collection}-edit-form`;
}

export function getAllFormSchemas(): Array<{ uid: string; schema: any }> {
  const result: Array<{ uid: string; schema: any }> = [];
  for (const { collection, fields } of COLLECTION_FORM_DEFS) {
    const createUid = getCreateFormUid(collection);
    const editUid = getEditFormUid(collection);
    result.push({ uid: createUid, schema: buildCreateFormSchema(createUid, collection, fields) });
    result.push({ uid: editUid, schema: buildEditFormSchema(editUid, collection, fields) });
  }
  return result;
}

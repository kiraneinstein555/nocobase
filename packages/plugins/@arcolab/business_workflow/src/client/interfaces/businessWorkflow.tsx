/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { CollectionFieldInterface } from '@nocobase/client';

const NAMESPACE = '@arcolab/business_workflow';

export class BusinessWorkflowFieldInterface extends CollectionFieldInterface {
  name = 'businessWorkflow';
  type = 'object';
  group = 'advanced';
  order = 10;
  title = `{{t("Business Workflow", { ns: "${NAMESPACE}" })}}`;
  description = `{{t("Attach a business workflow definition to this collection. All bw_* tracking fields are injected automatically.", { ns: "${NAMESPACE}" })}}`;
  sortable = false;
  hasDefaultValue = false;

  /**
   * This field is a "marker" field. Its sole purpose is to carry the selected
   * definitionId in `options.bwDefinitionId` so the fields.afterCreate server
   * hook can read it and trigger bw_* field injection + link table write.
   *
   * The actual persistent columns (bw_status, bw_mode, bw_workflow_instance_id,
   * etc.) are injected separately by injectWorkflowField().
   *
   * In the Admin UI (Add New / Edit records), this field renders via
   * BusinessWorkflowFieldRenderer which shows the live workflow panel (state,
   * transition buttons, flow chart) instead of a raw text input.
   *
   * We use type=string so NocoBase creates a single nullable varchar column
   * (named by the user, defaults to bw_master_definition) that stores the
   * chosen definition ID as a simple string reference.
   */
  default = {
    name: 'bw_master_definition',
    type: 'string',
    uiSchema: {
      type: 'string',
      title: 'Workflow',
      // BusinessWorkflowFieldRenderer is registered globally in plugin.tsx.
      // It shows the WorkflowRuntimePanel (state + transitions + chart) when
      // the record has an instance, or a "pending" badge in create mode.
      'x-component': 'BusinessWorkflowFieldRenderer',
      'x-read-pretty': false,
    },
  };

  properties = {
    // Field name is locked — always "bw_master_definition"
    // Overriding it here as read-only prevents the user from renaming it.
    name: {
      type: 'string',
      title: `{{t("Field Name", { ns: "${NAMESPACE}" })}}`,
      'x-decorator': 'FormItem',
      'x-component': 'Input',
      'x-component-props': { disabled: true },
      'x-initializer-props': { disabled: true },
    },
    bwDefinitionId: {
      type: 'string',
      title: `{{t("Workflow Definition", { ns: "${NAMESPACE}" })}}`,
      required: true,
      'x-decorator': 'FormItem',
      'x-component': 'WorkflowDefinitionSelect',
      description: `{{t("Select the workflow definition to attach. All bw_* sync fields are injected automatically.", { ns: "${NAMESPACE}" })}}`,
    },
  };
}

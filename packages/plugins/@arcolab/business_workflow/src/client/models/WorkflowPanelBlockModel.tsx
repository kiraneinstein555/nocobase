/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * WorkflowPanelBlockModel
 *
 * A FlowModel-based block that renders WorkflowRuntimePanel inside admin
 * collection pages (Add New / Edit drawers). It bridges the FlowModel
 * context (model.context.record) with the useRecord-based panel by wrapping
 * it in a RecordProvider.
 *
 * Registered via this.flowEngine.registerModels({ WorkflowPanelBlockModel }).
 * Can be added via "Add block" in the admin drawer or auto-injected by the
 * server-side hook when a form is created for bw_runtime_instance.
 */

/**
 * WorkflowPanelBlockModel
 *
 * Bridge FlowModel context to WorkflowRuntimePanel without URL parsing:
 * - pass the live form record from context
 * - pass collection/record keys from view args when available
 * - let WorkflowRuntimePanel decide final instance resolution
 */

import React from 'react';
import { tExpr } from '@nocobase/flow-engine';
import { BlockModel } from '@nocobase/client';
import { WorkflowRuntimePanel } from '../components/WorkflowRuntimePanel';

export class WorkflowPanelBlockModel extends BlockModel {
  renderComponent() {
    const inputArgs = this.context?.view?.inputArgs || {};
    const contextRecord = this.context?.record;
    const collectionName = inputArgs?.collectionName || this.context?.collection?.name;
    const recordId = inputArgs?.filterByTk ?? contextRecord?.id;

    return <WorkflowRuntimePanel collectionName={collectionName} recordId={recordId} recordData={contextRecord} />;
  }
}

WorkflowPanelBlockModel.define({
  label: tExpr('Workflow panel'),
  createModelOptions: {
    use: 'WorkflowPanelBlockModel',
  },
});

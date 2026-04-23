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

import React from 'react';
import { tExpr } from '@nocobase/flow-engine';
import { BlockModel, RecordProvider } from '@nocobase/client';
import { WorkflowRuntimePanel } from '../components/WorkflowRuntimePanel';

export class WorkflowPanelBlockModel extends BlockModel {
  renderComponent() {
    const filterByTk = this.context?.view?.inputArgs?.filterByTk;
    const collectionName = this.context?.view?.inputArgs?.collectionName;

    // Only show for bw_runtime_instance
    if (collectionName && collectionName !== 'bw_runtime_instance') {
      return null;
    }

    // Build a minimal record object that WorkflowRuntimePanel expects
    const record = filterByTk ? { id: filterByTk } : {};

    return (
      <RecordProvider record={record}>
        <WorkflowRuntimePanel instanceId={filterByTk} />
      </RecordProvider>
    );
  }
}

WorkflowPanelBlockModel.define({
  label: tExpr('Workflow panel'),
  createModelOptions: {
    use: 'WorkflowPanelBlockModel',
  },
});

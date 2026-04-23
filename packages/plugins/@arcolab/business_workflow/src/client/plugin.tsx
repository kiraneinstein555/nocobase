/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin, lazy, ExtendCollectionsProvider } from '@nocobase/client';
import { CollectionNameSelect } from './components/CollectionNameSelect';
import { WorkflowRuntimePanel } from './components/WorkflowRuntimePanel';
import { WorkflowPanelBlockInitializer, useWorkflowPanelVisible } from './components/WorkflowPanelBlockInitializer';
import { WorkflowDefinitionSelect } from './components/WorkflowDefinitionSelect';
import { BusinessWorkflowFieldRenderer } from './components/BusinessWorkflowFieldRenderer';
import { WorkflowPanelBlockModel } from './models';
import { BusinessWorkflowFieldInterface } from './interfaces/businessWorkflow';
import { allCollections } from './collections';

const { MasterLayerPage } = lazy(() => import('./pages/MasterLayerPage'), 'MasterLayerPage');
const { RuntimeLayerPage } = lazy(() => import('./pages/RuntimeLayerPage'), 'RuntimeLayerPage');
const { SupportLayerPage } = lazy(() => import('./pages/SupportLayerPage'), 'SupportLayerPage');

const NAMESPACE = 'businessWorkflow';

export class BusinessWorkflowClient extends Plugin {
  async load() {
    // Register custom field components available across all schemas
    this.app.addComponents({
      CollectionNameSelect,
      WorkflowRuntimePanel,
      WorkflowPanelBlockInitializer,
      WorkflowDefinitionSelect,
      BusinessWorkflowFieldRenderer,
    });

    // Register Business Workflow field type in "Add Field → Advanced"
    this.app.dataSourceManager.addFieldInterfaces([BusinessWorkflowFieldInterface]);

    // Register FlowModel-based blocks for admin collection pages
    this.flowEngine.registerModels({ WorkflowPanelBlockModel });

    // Register all bw_* collections globally so their fields are accessible from
    // ANY NocoBase block (e.g., when orders has bw_workflow_instance, the CM can
    // resolve bw_runtime_instance sub-fields like definition, version, currentState).
    this.app.addProvider(ExtendCollectionsProvider, { collections: allCollections });

    // ── Register Workflow Panel in all popup/drawer "Add block" menus ────────
    // This allows users to add the workflow panel inside any bw_runtime_instance form
    // from the admin UI via the schema designer's "Other blocks" section.
    const workflowPanelInitializerItem = {
      title: 'Workflow Panel',
      Component: 'WorkflowPanelBlockInitializer',
      useVisible: useWorkflowPanelVisible,
    };

    // Edit / View popup (e.g., /admin/xxx/view/yyy)
    this.app.schemaInitializerManager.addItem(
      'popup:common:addBlock',
      'otherBlocks.workflowPanel',
      workflowPanelInitializerItem,
    );

    // Add New popup (e.g., /admin/xxx → Add New button)
    this.app.schemaInitializerManager.addItem(
      'popup:addNew:addBlock',
      'otherBlocks.workflowPanel',
      workflowPanelInitializerItem,
    );

    // Also support deprecated initializer names for backwards compat
    this.app.schemaInitializerManager.addItem(
      'RecordBlockInitializers',
      'otherBlocks.workflowPanel',
      workflowPanelInitializerItem,
    );
    this.app.schemaInitializerManager.addItem(
      'CreateFormBlockInitializers',
      'otherBlocks.workflowPanel',
      workflowPanelInitializerItem,
    );

    // Root: Business Workflow
    this.app.pluginSettingsManager.add(NAMESPACE, {
      title: 'Business Workflow',
      icon: 'ClusterOutlined',
      isPinned: true,
      sort: 300,
    });

    // Master Layer — Definition, Version, State, ParallelGroup, etc.
    this.app.pluginSettingsManager.add(`${NAMESPACE}.master`, {
      title: 'Master Layer',
      icon: 'BookOutlined',
      Component: MasterLayerPage,
      sort: 1,
    });

    // Runtime Layer — Instance, Task, StateTransition, etc.
    this.app.pluginSettingsManager.add(`${NAMESPACE}.runtime`, {
      title: 'Runtime Layer',
      icon: 'ThunderboltOutlined',
      Component: RuntimeLayerPage,
      sort: 2,
    });

    // Support Layer — Group, RoleMapping, TimerJob, GroupUser
    this.app.pluginSettingsManager.add(`${NAMESPACE}.support`, {
      title: 'Support Layer',
      icon: 'ToolOutlined',
      Component: SupportLayerPage,
      sort: 3,
    });
  }
}

export default BusinessWorkflowClient;

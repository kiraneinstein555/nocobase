/**
 * Business Workflow Plugin (Client)
 */

import { Plugin, lazy, ExtendCollectionsProvider } from '@nocobase/client';
import { CollectionNameSelect } from './components/CollectionNameSelect';
import { WorkflowRuntimePanel } from './components/WorkflowRuntimePanel';
import { WorkflowPanelBlockInitializer, useWorkflowPanelVisible } from './components/WorkflowPanelBlockInitializer';
import { WorkflowDefinitionSelect } from './components/WorkflowDefinitionSelect';
import { BusinessWorkflowFieldRenderer } from './components/BusinessWorkflowFieldRenderer';
import { WorkflowRowAction } from './components/WorkflowRowAction';
import { WorkflowPanelBlockModel } from './models';
import { BusinessWorkflowFieldInterface } from './interfaces/businessWorkflow';
import { allCollections } from './collections';

// Lazy pages
const { MasterLayerPage } = lazy(() => import('./pages/MasterLayerPage'), 'MasterLayerPage');
const { RuntimeLayerPage } = lazy(() => import('./pages/RuntimeLayerPage'), 'RuntimeLayerPage');
const { SupportLayerPage } = lazy(() => import('./pages/SupportLayerPage'), 'SupportLayerPage');

const NAMESPACE = 'businessWorkflow';

export class BusinessWorkflowClient extends Plugin {
  async load() {
    /**
     * ─────────────────────────────────────────────────────────────
     * 1. Register ALL custom components (VERY IMPORTANT)
     * ─────────────────────────────────────────────────────────────
     */
    this.app.addComponents({
      CollectionNameSelect,
      WorkflowRuntimePanel,
      WorkflowPanelBlockInitializer,
      WorkflowDefinitionSelect,
      BusinessWorkflowFieldRenderer,
      WorkflowRowAction,
    });

    /**
     * Register hooks used by initializers
     */
    this.app.addScopes({
      useWorkflowPanelVisible,
    });

    /**
     * ─────────────────────────────────────────────────────────────
     * 2. Register BlockModel (CRITICAL FIX)
     * ─────────────────────────────────────────────────────────────
     */
    this.flowEngine.registerModels({
      WorkflowPanelBlockModel,
    });

    /**
     * ─────────────────────────────────────────────────────────────
     * 3. Register custom field type
     * ─────────────────────────────────────────────────────────────
     */
    this.app.dataSourceManager.addFieldInterfaces([BusinessWorkflowFieldInterface]);

    /**
     * ─────────────────────────────────────────────────────────────
     * 4. Register all bw_* collections globally
     * ─────────────────────────────────────────────────────────────
     */
    this.app.addProvider(ExtendCollectionsProvider, {
      collections: allCollections,
    });

    /**
     * ─────────────────────────────────────────────────────────────
     * 5. Register Workflow Panel in "Add Block" menus
     * ─────────────────────────────────────────────────────────────
     */

    const workflowPanelInitializerItem = {
      title: 'Workflow Panel',
      Component: 'WorkflowPanelBlockInitializer',

      /**
       * CRITICAL FIX: Use the proper visibility hook, not a blanket true.
       * 
       * useWorkflowPanelVisible() checks if the current collection is 
       * bw_runtime_instance. This prevents the initializer from showing
       * in unrelated collections (orders, users, etc.).
       */
      useVisible: 'useWorkflowPanelVisible',
    };

    // Edit / View popup
    this.app.schemaInitializerManager.addItem(
      'popup:common:addBlock',
      'otherBlocks.workflowPanel',
      workflowPanelInitializerItem,
    );

    // Add New popup
    this.app.schemaInitializerManager.addItem(
      'popup:addNew:addBlock',
      'otherBlocks.workflowPanel',
      workflowPanelInitializerItem,
    );

    // Backward compatibility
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

    /**
     * ─────────────────────────────────────────────────────────────
     * 6. Plugin Settings (Sidebar Menu)
     * ─────────────────────────────────────────────────────────────
     */

    // Root
    this.app.pluginSettingsManager.add(NAMESPACE, {
      title: 'Business Workflow',
      icon: 'ClusterOutlined',
      isPinned: true,
      sort: 300,
    });

    // Master Layer
    this.app.pluginSettingsManager.add(`${NAMESPACE}.master`, {
      title: 'Master Layer',
      icon: 'BookOutlined',
      Component: MasterLayerPage,
      sort: 1,
    });

    // Runtime Layer
    this.app.pluginSettingsManager.add(`${NAMESPACE}.runtime`, {
      title: 'Runtime Layer',
      icon: 'ThunderboltOutlined',
      Component: RuntimeLayerPage,
      sort: 2,
    });

    // Support Layer
    this.app.pluginSettingsManager.add(`${NAMESPACE}.support`, {
      title: 'Support Layer',
      icon: 'ToolOutlined',
      Component: SupportLayerPage,
      sort: 3,
    });
  }
}

export default BusinessWorkflowClient;

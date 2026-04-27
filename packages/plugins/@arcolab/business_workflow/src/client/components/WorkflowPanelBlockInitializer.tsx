/**
 * WorkflowPanelBlockInitializer
 *
 * Adds a Workflow Runtime Panel block inside bw_runtime_instance edit forms.
 * Appears under "Other blocks" in the admin UI.
 *
 * The panel is rendered via FlowModel (BlockRenderer → WorkflowPanelBlockModel),
 * which embeds the React component tree within the FlowModel context.
 *
 * The WorkflowRuntimePanel component uses React hooks (useRecord) to read the
 * bw_runtime_instance record from the form's RecordProvider context, created by
 * the FlowModel framework.
 */

import React from 'react';
import { ApartmentOutlined } from '@ant-design/icons';
import {
  SchemaInitializerItem,
  useSchemaInitializer,
  useSchemaInitializerItem,
  useCollection,
  useFormBlockContext,
} from '@nocobase/client';

export const WorkflowPanelBlockInitializer = () => {
  const { insert } = useSchemaInitializer();
  const itemConfig = useSchemaInitializerItem();
  const visible = useWorkflowPanelVisible();
  const formContext = useFormBlockContext();

  // Only show this initializer if we're in the right collection context
  // AND we're in EDIT mode (action === 'get', not 'create' for Add New)
  // Debug: formContext may be undefined if not inside a form context
  if (!visible || !formContext || formContext.action !== 'get') {
    return null;
  }

  return (
    <SchemaInitializerItem
      {...itemConfig}
      icon={<ApartmentOutlined />}
      onClick={() => {
        insert({
          type: 'void',

          // Wrap in CardItem for visual separation
          'x-decorator': 'CardItem',
          'x-decorator-props': {
            title: 'Workflow',
          },

          // BlockRenderer + BlockModel will handle rendering
          'x-component': 'BlockRenderer',
          'x-component-props': {
            use: 'WorkflowPanelBlockModel',
          },
        });
      }}
    />
  );
};

/**
 * Controls visibility of the initializer
 *
 * IMPORTANT: Only show for bw_runtime_instance collection.
 * The block should ONLY be inserted into edit forms for workflow instances.
 * All other collections should NOT show this initializer.
 */
export const useWorkflowPanelVisible = () => {
  const collection = useCollection();

  // ✓ CORRECT: Only show for workflow instances
  return collection?.name === 'bw_runtime_instance';

  // Old debug code (DO NOT USE):
  // return true;  // This would show the initializer everywhere!
};

/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * WorkflowPanelBlockInitializer
 *
 * Schema initializer item that adds a Workflow Runtime Panel block
 * inside any popup/drawer form. Shows in the "Other blocks" section
 * of the "Add block" menu in the admin UI.
 *
 * Only visible when the current collection is bw_runtime_instance.
 */

import { ApartmentOutlined } from '@ant-design/icons';
import React from 'react';
import { SchemaInitializerItem, useSchemaInitializer, useSchemaInitializerItem, useCollection } from '@nocobase/client';

export const WorkflowPanelBlockInitializer = () => {
  const { insert } = useSchemaInitializer();
  const itemConfig = useSchemaInitializerItem();

  return (
    <SchemaInitializerItem
      {...itemConfig}
      icon={<ApartmentOutlined />}
      onClick={() => {
        insert({
          type: 'void',
          'x-decorator': 'CardItem',
          'x-decorator-props': {
            title: 'Workflow',
          },
          'x-component': 'WorkflowRuntimePanel',
        });
      }}
    />
  );
};

/**
 * Hook to conditionally show the initializer only for bw_runtime_instance.
 */
export const useWorkflowPanelVisible = () => {
  const collection = useCollection();
  return collection?.name === 'bw_runtime_instance';
};

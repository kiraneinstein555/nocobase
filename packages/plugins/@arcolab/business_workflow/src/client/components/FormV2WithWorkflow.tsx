/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * FormV2WithWorkflow
 *
 * Wraps the built-in FormV2 component to auto-inject the WorkflowRuntimePanel
 * after every form for the `bw_runtime_instance` collection.
 *
 * This enables the workflow panel to appear automatically in the admin UI
 * without requiring Design Mode → Add Block.
 *
 * For all other collections, it renders identically to the original FormV2.
 */

import React from 'react';
import { useCollection } from '@nocobase/client';
import { useFormBlockContext } from '@nocobase/client';
import { WorkflowRuntimePanel } from './WorkflowRuntimePanel';

/**
 * Stored reference to the original FormV2 component.
 * Set once during plugin.load() via setOriginalFormV2().
 */
let OriginalFormV2: any = null;

export function setOriginalFormV2(component: any) {
  OriginalFormV2 = component;
}

export const FormV2WithWorkflow: any = (props: any) => {
  const collection = useCollection();
  const formBlockCtx = useFormBlockContext();

  if (!OriginalFormV2) {
    return null;
  }

  const isInstanceForm =
    collection?.name === 'bw_runtime_instance' || formBlockCtx?.collectionName === 'bw_runtime_instance';

  // For edit forms (type === 'update'), show the workflow panel
  const isEditForm = formBlockCtx?.type === 'update';

  return (
    <>
      <OriginalFormV2 {...props} />
      {isInstanceForm && isEditForm && <WorkflowRuntimePanel />}
    </>
  );
};

// Copy static properties from FormV2 (Designer, Templates, etc.)
// These are set in plugin.load() after we get A reference to the original
FormV2WithWorkflow.displayName = 'FormV2WithWorkflow';

/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * InstanceDetailPanel
 *
 * Thin wrapper — delegates entirely to WorkflowRuntimePanel.
 * Kept for backward-compatibility with the 'DetailPanel' x-component slot
 * registered in crudSchema / CollectionCRUD.
 */

export { WorkflowRuntimePanel as InstanceDetailPanel } from './WorkflowRuntimePanel';

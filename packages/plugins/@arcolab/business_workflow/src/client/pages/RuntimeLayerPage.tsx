/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { Tabs } from 'antd';
import {
  AppstoreOutlined,
  CheckCircleOutlined,
  SwapOutlined,
  WarningOutlined,
  FileSearchOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { CollectionCRUD } from '../components/CollectionCRUD';
import { WorkflowRuntimePanel } from '../components/WorkflowRuntimePanel';
import { CrudField } from '../schemas/crudSchema';
import { allCollections } from '../collections';

// ── bw_runtime_instance ──────────────────────────────────────────────────────
// Note: assignedGroup, assignedTo, is_locked are shown in the WorkflowRuntimePanel
// inside the Edit drawer — not as table columns, to avoid component resolution errors.
const instanceFields: CrudField[] = [
  { name: 'definition', title: 'Definition', isAssociation: true },
  { name: 'version', title: 'Version', isAssociation: true },
  { name: 'collection_name', title: 'Collection Name' },
  { name: 'record_id', title: 'Record ID', width: 120 },
  { name: 'currentState', title: 'Current State', isAssociation: true },
  { name: 'status', title: 'Status', width: 130 },
  { name: 'mode', title: 'Mode', width: 120 },
  { name: 'startedByUser', title: 'Started By', isAssociation: true },
  { name: 'started_at', title: 'Started At', width: 160 },
  { name: 'ended_at', title: 'Ended At', width: 160 },
];

// ── bw_runtime_task ──────────────────────────────────────────────────────────
const taskFields: CrudField[] = [
  { name: 'instance', title: 'Instance', isAssociation: true },
  { name: 'state', title: 'State', isAssociation: true },
  { name: 'assigned_group', title: 'Assigned Group', isAssociation: true },
  { name: 'assignee', title: 'Assigned To', isAssociation: true },
  { name: 'status', title: 'Status', width: 130 },
  { name: 'opened_at', title: 'Opened At', width: 160 },
  { name: 'closed_at', title: 'Closed At', width: 160 },
];

// ── bw_runtime_state_transition ──────────────────────────────────────────────
const stateTransitionFields: CrudField[] = [
  { name: 'instance', title: 'Instance', isAssociation: true },
  { name: 'fromState', title: 'From State', isAssociation: true },
  { name: 'toState', title: 'To State', isAssociation: true },
  { name: 'user', title: 'User', isAssociation: true },
  { name: 'trigger_type', title: 'Trigger Type', width: 130 },
  { name: 'comment', title: 'Comment', width: 200 },
];

// ── bw_runtime_exception ─────────────────────────────────────────────────────
const exceptionFields: CrudField[] = [
  { name: 'instance', title: 'Instance', isAssociation: true },
  { name: 'state', title: 'State', isAssociation: true },
  { name: 'decision', title: 'Decision', width: 150 },
  { name: 'justification', title: 'Justification', width: 200 },
  { name: 'deviation_fields', title: 'Deviation Fields' },
  { name: 'returnState', title: 'Return State', isAssociation: true },
  { name: 'creator', title: 'Created By', isAssociation: true },
];

// ── bw_runtime_audit ─────────────────────────────────────────────────────────
const auditFields: CrudField[] = [
  { name: 'instance', title: 'Instance', isAssociation: true },
  { name: 'event_type', title: 'Event Type' },
  { name: 'timestamp', title: 'Timestamp', width: 180 },
  { name: 'user', title: 'User', isAssociation: true },
  { name: 'details', title: 'Details' },
  { name: 'esign_hash', title: 'E-Sign Hash' },
];

// ── bw_runtime_delegation ────────────────────────────────────────────────────
const delegationFields: CrudField[] = [
  { name: 'task', title: 'Task', isAssociation: true },
  { name: 'delegator', title: 'Delegated By', isAssociation: true },
  { name: 'delegate', title: 'Delegated To', isAssociation: true },
  { name: 'start_at', title: 'Start At', width: 180 },
  { name: 'end_at', title: 'End At', width: 180 },
  { name: 'reason', title: 'Reason' },
];

export const RuntimeLayerPage: React.FC = () => {
  return (
    <Tabs
      items={[
        {
          key: 'instance',
          label: 'Instance',
          icon: <AppstoreOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_runtime_instance"
              collections={allCollections}
              fields={instanceFields}
              EditDetailPanel={WorkflowRuntimePanel}
            />
          ),
        },
        {
          key: 'task',
          label: 'Task',
          icon: <CheckCircleOutlined />,
          children: (
            <CollectionCRUD collectionName="bw_runtime_task" collections={allCollections} fields={taskFields} />
          ),
        },
        {
          key: 'stateTransition',
          label: 'State Transition',
          icon: <SwapOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_runtime_state_transition"
              collections={allCollections}
              fields={stateTransitionFields}
            />
          ),
        },
        {
          key: 'exception',
          label: 'Exception',
          icon: <WarningOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_runtime_exception"
              collections={allCollections}
              fields={exceptionFields}
            />
          ),
        },
        {
          key: 'audit',
          label: 'Audit',
          icon: <FileSearchOutlined />,
          children: (
            <CollectionCRUD collectionName="bw_runtime_audit" collections={allCollections} fields={auditFields} />
          ),
        },
        {
          key: 'delegation',
          label: 'Delegation',
          icon: <TeamOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_runtime_delegation"
              collections={allCollections}
              fields={delegationFields}
            />
          ),
        },
      ]}
    />
  );
};

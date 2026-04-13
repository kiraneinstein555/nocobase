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
  BookOutlined,
  HistoryOutlined,
  DotChartOutlined,
  SplitCellsOutlined,
  BellOutlined,
  ProfileOutlined,
  EditOutlined,
  SwapOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { CollectionCRUD } from '../components/CollectionCRUD';
import { FieldConfigEditor } from '../components/FieldConfigEditor';
import { CrudField } from '../schemas/crudSchema';
import { allCollections } from '../collections';

// ── bw_master_definition ─────────────────────────────────────────────────────
const definitionFields: CrudField[] = [
  { name: 'name', title: 'Name' },
  { name: 'code', title: 'Code' },
  { name: 'description', title: 'Description', width: 200 },
  { name: 'status', title: 'Status', width: 120 },
  { name: 'createdByUser', title: 'Created By', isAssociation: true },
];

// ── bw_master_version ────────────────────────────────────────────────────────
const versionFields: CrudField[] = [
  { name: 'definition', title: 'Definition', isAssociation: true },
  { name: 'version_number', title: 'Version Number', width: 130 },
  { name: 'is_active', title: 'Is Active', width: 100 },
  { name: 'config_snapshot', title: 'Config Snapshot', width: 200 },
  { name: 'activatedByUser', title: 'Activated By', isAssociation: true },
  { name: 'activated_at', title: 'Activated At', width: 160 },
];

// ── bw_master_state ──────────────────────────────────────────────────────────
const stateFields: CrudField[] = [
  { name: 'version', title: 'Workflow Version', isAssociation: true },
  { name: 'name', title: 'State Name' },
  { name: 'code', title: 'State Code' },
  { name: 'sequence', title: 'Sequence', width: 100 },
  { name: 'is_start', title: 'Start', width: 80 },
  { name: 'is_end', title: 'End', width: 80 },
  { name: 'assigned_group', title: 'Assigned Group', isAssociation: true },
  { name: 'comment_rule', title: 'Comment Rule', width: 130 },
  { name: 'parallelGroup', title: 'Parallel Group', isAssociation: true },
  { name: 'permissions', title: 'Permissions' },
];

// ── bw_master_parallel_group ─────────────────────────────────────────────────
const parallelGroupFields: CrudField[] = [
  { name: 'version', title: 'Workflow Version', isAssociation: true },
  { name: 'name', title: 'Parallel Block Name' },
  { name: 'negative_flow_rule', title: 'Negative Flow Rule', width: 160 },
];

// ── bw_master_notification_rule ──────────────────────────────────────────────
const notificationRuleFields: CrudField[] = [
  { name: 'version', title: 'Version', isAssociation: true },
  { name: 'state', title: 'State', isAssociation: true },
  { name: 'event_type', title: 'Event Type' },
  { name: 'template_id', title: 'Template ID', width: 150 },
];

// ── bw_master_precondition_rule ──────────────────────────────────────────────
const preconditionRuleFields: CrudField[] = [
  { name: 'state', title: 'State', isAssociation: true },
  { name: 'rule_type', title: 'Rule Type' },
  { name: 'rule_expression', title: 'Expression', width: 250 },
];

// ── bw_master_signature_requirement ──────────────────────────────────────────
const signatureFields: CrudField[] = [
  { name: 'version', title: 'Version', isAssociation: true },
  { name: 'state', title: 'State', isAssociation: true },
  { name: 'signature_type', title: 'Signature Type' },
  { name: 'reason_required', title: 'Reason Required', width: 130 },
];

// ── bw_master_transition ─────────────────────────────────────────────────────
const transitionFields: CrudField[] = [
  { name: 'version', title: 'Version', isAssociation: true },
  { name: 'fromState', title: 'From State', isAssociation: true },
  { name: 'toState', title: 'To State', isAssociation: true },
  { name: 'name', title: 'Transition Name' },
  { name: 'trigger_type', title: 'Trigger Type', width: 130 },
  { name: 'guard_expression', title: 'Guard Expression', width: 200 },
];

export const MasterLayerPage: React.FC = () => {
  return (
    <Tabs
      items={[
        {
          key: 'definition',
          label: 'Definition',
          icon: <BookOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_master_definition"
              collections={allCollections}
              fields={definitionFields}
            />
          ),
        },
        {
          key: 'version',
          label: 'Version',
          icon: <HistoryOutlined />,
          children: (
            <CollectionCRUD collectionName="bw_master_version" collections={allCollections} fields={versionFields} />
          ),
        },
        {
          key: 'state',
          label: 'State',
          icon: <DotChartOutlined />,
          children: (
            <CollectionCRUD collectionName="bw_master_state" collections={allCollections} fields={stateFields} />
          ),
        },
        {
          key: 'parallelGroup',
          label: 'Parallel Group',
          icon: <SplitCellsOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_master_parallel_group"
              collections={allCollections}
              fields={parallelGroupFields}
            />
          ),
        },
        {
          key: 'notificationRule',
          label: 'Notification Rule',
          icon: <BellOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_master_notification_rule"
              collections={allCollections}
              fields={notificationRuleFields}
            />
          ),
        },
        {
          key: 'preconditionRule',
          label: 'Precondition Rule',
          icon: <ProfileOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_master_precondition_rule"
              collections={allCollections}
              fields={preconditionRuleFields}
            />
          ),
        },
        {
          key: 'signatureRequirement',
          label: 'Signature Requirement',
          icon: <EditOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_master_signature_requirement"
              collections={allCollections}
              fields={signatureFields}
            />
          ),
        },
        {
          key: 'transition',
          label: 'Transition',
          icon: <SwapOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_master_transition"
              collections={allCollections}
              fields={transitionFields}
            />
          ),
        },
        {
          key: 'uiConfig',
          label: 'UI Config',
          icon: <SettingOutlined />,
          children: <FieldConfigEditor />,
        },
      ]}
    />
  );
};

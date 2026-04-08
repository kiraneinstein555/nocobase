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
import { DeploymentUnitOutlined, UsergroupAddOutlined, TeamOutlined, HourglassOutlined } from '@ant-design/icons';
import { CollectionCRUD } from '../components/CollectionCRUD';
import { CrudField } from '../schemas/crudSchema';
import { allCollections } from '../collections';

// ── bw_support_group ─────────────────────────────────────────────────────────
const groupFields: CrudField[] = [
  { name: 'name', title: 'Group Name' },
  { name: 'description', title: 'Description', width: 200 },
  { name: 'isa95_scope', title: 'ISA-95 Scope' },
  { name: 'designation_rule', title: 'Designation Rule' },
];

// ── bw_support_role_mapping ──────────────────────────────────────────────────
const roleMappingFields: CrudField[] = [
  { name: 'user', title: 'User', isAssociation: true },
  { name: 'designation', title: 'Designation' },
  { name: 'location', title: 'Location' },
  { name: 'isa95_node', title: 'ISA-95 Node' },
];

// ── bw_support_timer_job ─────────────────────────────────────────────────────
const timerJobFields: CrudField[] = [
  { name: 'instance', title: 'Instance', isAssociation: true },
  { name: 'state', title: 'State', isAssociation: true },
  { name: 'job_type', title: 'Job Type' },
  { name: 'trigger_at', title: 'Trigger At', width: 180 },
  { name: 'status', title: 'Status', width: 120 },
];

// ── bw_support_group_user ────────────────────────────────────────────────────
const groupUserFields: CrudField[] = [
  { name: 'group', title: 'Group', isAssociation: true },
  { name: 'user', title: 'User', isAssociation: true },
  { name: 'job_type', title: 'Job Type', width: 150 },
];

export const SupportLayerPage: React.FC = () => {
  return (
    <Tabs
      items={[
        {
          key: 'supportGroup',
          label: 'Support Group',
          icon: <DeploymentUnitOutlined />,
          children: (
            <CollectionCRUD collectionName="bw_support_group" collections={allCollections} fields={groupFields} />
          ),
        },
        {
          key: 'groupUsers',
          label: 'Group Users',
          icon: <UsergroupAddOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_support_group_user"
              collections={allCollections}
              fields={groupUserFields}
            />
          ),
        },
        {
          key: 'roleMapping',
          label: 'Role Mapping',
          icon: <TeamOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_support_role_mapping"
              collections={allCollections}
              fields={roleMappingFields}
            />
          ),
        },
        {
          key: 'timerJob',
          label: 'Timer Job',
          icon: <HourglassOutlined />,
          children: (
            <CollectionCRUD
              collectionName="bw_support_timer_job"
              collections={allCollections}
              fields={timerJobFields}
            />
          ),
        },
      ]}
    />
  );
};

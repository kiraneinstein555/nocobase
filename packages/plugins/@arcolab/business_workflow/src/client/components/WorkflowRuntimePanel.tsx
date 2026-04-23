/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * WorkflowRuntimePanel
 *
 * The primary workflow runtime UI component. Embeds directly inside the
 * instance Add New / Edit form — no separate navigation required.
 *
 * Sections (Tab layout):
 *   ① Status & Actions  — current state, assignment, lock, transition buttons
 *   ② Flow Chart        — visual graph with current-state highlight
 *   ③ Linked Record     — the related business collection form (if linked)
 *
 * Data strategy:
 *   • reads instanceId from the form record context (useRecord) or from props
 *   • all API calls are internal — no prop drilling needed
 *   • refreshKey state drives re-render after transitions or lock toggle
 */

import React, { useState, useCallback } from 'react';
import { Tabs, Empty, Spin, Divider, Typography } from 'antd';
import { DashboardOutlined, ApartmentOutlined, FormOutlined } from '@ant-design/icons';
import { observer } from '@formily/react';
import { useRecord, useAPIClient, useRequest } from '@nocobase/client';
import { DynamicCollectionForm } from './DynamicCollectionForm';
import { WorkflowFlowChart } from './WorkflowFlowChart';
import { StatePanel } from './StatePanel';
import { TransitionButtons } from './TransitionButtons';

const { Title } = Typography;

interface WorkflowRuntimePanelProps {
  /** Optional explicit instanceId — falls back to record.id from form context */
  instanceId?: string | number;
}

export const WorkflowRuntimePanel: React.FC<WorkflowRuntimePanelProps> = observer(({ instanceId: propId }) => {
  const record = useRecord();
  const api = useAPIClient();
  const [refreshKey, setRefreshKey] = useState(0);

  // Prefer prop, then form record — undefined when in "Add New" (no ID yet)
  const rawInstanceId: string | number | undefined = propId ?? record?.id;
  const instanceId: string | undefined = rawInstanceId != null ? String(rawInstanceId) : undefined;
  const rawVersionId: string | number | undefined = record?.version_id;
  const collectionName: string | undefined = record?.collection_name;
  const versionId: string | undefined = rawVersionId != null ? String(rawVersionId) : undefined;

  // ── Data fetching ────────────────────────────────────────────────────────────
  const {
    data: instanceData,
    loading,
    refresh: refreshInstance,
  } = useRequest<any>(
    () =>
      api
        .request({
          url: 'bw_workflow:getLinkedRecord',
          params: { instanceId },
        })
        .then((res) => res.data?.data ?? {}),
    { ready: !!instanceId, refreshDeps: [instanceId, refreshKey] },
  );

  // Prefer freshly-fetched data; fall back to whatever the form record has
  const instance = instanceData?.instance ?? (instanceId ? record : null);

  const currentStateName: string = instance?.currentState?.name ?? '';
  const currentStateCode: string = instance?.currentState?.code ?? '';
  const currentStatus: string = instance?.status ?? '';
  const isLocked: boolean = !!instance?.is_locked;
  const isEndState: boolean = !!instance?.currentState?.is_end;
  const assignedGroupName: string = instance?.assignedGroup?.name ?? '';
  const assignedToName: string = instance?.assignedTo?.nickname ?? instance?.assignedTo?.username ?? '';

  // ── Callbacks ────────────────────────────────────────────────────────────────
  const handleTransitionComplete = useCallback(() => {
    setRefreshKey((k) => k + 1);
    refreshInstance();
  }, [refreshInstance]);

  const handleLockToggle = useCallback(() => {
    setRefreshKey((k) => k + 1);
    refreshInstance();
  }, [refreshInstance]);

  // ── Empty state (Add New form — no record saved yet) ─────────────────────────
  if (!instanceId) {
    return <Empty style={{ padding: '24px 0' }} description="Save the instance first to activate the workflow panel" />;
  }

  // ── Tab definitions ──────────────────────────────────────────────────────────
  const tabItems = [
    {
      key: 'status',
      label: (
        <span>
          <DashboardOutlined style={{ marginRight: 4 }} />
          Status &amp; Actions
        </span>
      ),
      children: (
        <Spin spinning={loading}>
          <StatePanel
            currentStateName={currentStateName}
            currentStateCode={currentStateCode}
            status={currentStatus}
            assignedGroupName={assignedGroupName}
            assignedToName={assignedToName}
            isLocked={isLocked}
            isEndState={isEndState}
          />
          <Divider style={{ margin: '12px 0' }} />
          <TransitionButtons
            instanceId={instanceId}
            isLocked={isLocked}
            onTransitionComplete={handleTransitionComplete}
            onLockToggle={handleLockToggle}
          />
        </Spin>
      ),
    },
    {
      key: 'chart',
      label: (
        <span>
          <ApartmentOutlined style={{ marginRight: 4 }} />
          Flow Chart
        </span>
      ),
      children: <WorkflowFlowChart instanceId={instanceId} key={refreshKey} />,
    },
    ...(collectionName
      ? [
          {
            key: 'linked',
            label: (
              <span>
                <FormOutlined style={{ marginRight: 4 }} />
                {collectionName}
              </span>
            ),
            children: (
              <DynamicCollectionForm instanceId={instanceId} collectionName={collectionName} versionId={versionId} />
            ),
          },
        ]
      : []),
  ];

  return (
    <div
      style={{
        marginTop: 12,
        paddingTop: 12,
        borderTop: '2px solid #f0f0f0',
      }}
    >
      <Title level={5} style={{ margin: '0 0 8px 0', color: '#595959' }}>
        Workflow
      </Title>
      <Tabs defaultActiveKey="status" type="card" size="small" items={tabItems} />
    </div>
  );
});

WorkflowRuntimePanel.displayName = 'WorkflowRuntimePanel';

/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * BusinessWorkflowFieldRenderer
 *
 * Renders inside Admin UI forms (Add New / Edit) for any business collection
 * that has a "Business Workflow" field attached.
 *
 * Behaviour:
 *  ── Create mode (record has no bw_workflow_instance_id yet) ──────────────
 *    Shows the linked definition name (read-only badge) and a notice that
 *    the workflow instance will start automatically on first Save.
 *
 *  ── Edit mode (record has bw_workflow_instance_id) ───────────────────────
 *    Embeds a compact workflow panel with two tabs:
 *      • Status & Actions  – current state, status badge, transition buttons
 *      • Flow Chart        – visual graph with current-state highlight
 *
 * This component is registered globally as 'BusinessWorkflowFieldRenderer'
 * and used as the x-component of the businessWorkflow field interface so that
 * every business collection form automatically shows the workflow panel.
 *
 * DATA strategy
 *  • Reads bw_workflow_instance_id and bw_definition_name from useRecord() —
 *    these are the denormalized columns already written by writeBackWorkflowFields.
 *  • All API calls go through existing bw_workflow:* endpoints.
 *  • No form mutations — this is a pure display + action panel.
 */

import React, { useCallback, useState } from 'react';
import { Badge, Button, Card, Descriptions, Divider, Empty, Spin, Tabs, Tag, Typography } from 'antd';
import {
  ApartmentOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  ExclamationCircleOutlined,
  LockOutlined,
  ReloadOutlined,
  UnlockOutlined,
} from '@ant-design/icons';
import { connect, mapReadPretty } from '@formily/react';
import { useAPIClient, useRecord, useRequest } from '@nocobase/client';
import { StatePanel } from './StatePanel';
import { TransitionButtons } from './TransitionButtons';
import { WorkflowFlowChart } from './WorkflowFlowChart';

const { Text } = Typography;

/* ------------------------------------------------------------------ */
/*  DefinitionBadge — shown in Create mode (no instance yet)          */
/* ------------------------------------------------------------------ */

const DefinitionBadge: React.FC<{ definitionId?: string; definitionName?: string; definitionCode?: string }> = ({
  definitionId,
  definitionName,
  definitionCode,
}) => {
  const api = useAPIClient();

  // Only fetch if we don't have the name already (usually already in denorm fields)
  const { data: fetched, loading } = useRequest<any>(
    () =>
      definitionId && !definitionName
        ? api
            .request({ url: 'bw_master_definition:get', params: { filterByTk: definitionId } })
            .then((r) => r.data?.data)
        : Promise.resolve(null),
    { ready: !!(definitionId && !definitionName), refreshDeps: [definitionId] },
  );

  const name = definitionName || fetched?.name || definitionId || '—';
  const code = definitionCode || fetched?.code || '';

  return (
    <Card size="small" style={{ borderLeft: '4px solid #1890ff', marginTop: 4 }} bodyStyle={{ padding: '10px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <ApartmentOutlined style={{ fontSize: 20, color: '#1890ff' }} />
        {loading ? (
          <Spin size="small" />
        ) : (
          <div>
            <Text type="secondary" style={{ fontSize: 11 }}>
              Workflow Definition
            </Text>
            <br />
            <Text strong style={{ fontSize: 14 }}>
              {name}
            </Text>
            {code && (
              <Text type="secondary" style={{ fontSize: 12, marginLeft: 8 }}>
                [{code}]
              </Text>
            )}
          </div>
        )}
      </div>
      <Divider style={{ margin: '10px 0 6px' }} />
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        style={{ margin: 0 }}
        description={
          <Text type="secondary" style={{ fontSize: 12 }}>
            Workflow instance will start automatically when this record is saved.
          </Text>
        }
      />
    </Card>
  );
};

/* ------------------------------------------------------------------ */
/*  InstancePanel — shown in Edit mode (instance exists)              */
/* ------------------------------------------------------------------ */

const InstancePanel: React.FC<{ instanceId: string }> = ({ instanceId }) => {
  const api = useAPIClient();
  const [refreshKey, setRefreshKey] = useState(0);

  const { data: instanceData, loading } = useRequest<any>(
    () =>
      api.request({ url: 'bw_workflow:getLinkedRecord', params: { instanceId } }).then((res) => res.data?.data ?? {}),
    { ready: !!instanceId, refreshDeps: [instanceId, refreshKey] },
  );

  const instance = instanceData?.instance ?? {};

  const currentStateName: string = instance?.currentState?.name ?? instance?.bw_current_state_name ?? '';
  const currentStateCode: string = instance?.currentState?.code ?? '';
  const currentStatus: string = instance?.status ?? instance?.bw_status ?? '';
  const isLocked: boolean = !!instance?.is_locked;
  const isEndState: boolean = !!instance?.currentState?.is_end;
  const assignedGroupName: string = instance?.assignedGroup?.name ?? '';
  const assignedToName: string = instance?.assignedTo?.nickname ?? instance?.assignedTo?.username ?? '';

  const handleRefresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  const tabItems = [
    {
      key: 'status',
      label: 'Status & Actions',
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
          <Divider style={{ margin: '10px 0' }} />
          <TransitionButtons
            instanceId={instanceId}
            isLocked={isLocked}
            onTransitionComplete={handleRefresh}
            onLockToggle={handleRefresh}
          />
        </Spin>
      ),
    },
    {
      key: 'chart',
      label: 'Flow Chart',
      children: <WorkflowFlowChart instanceId={instanceId} key={`chart-${refreshKey}`} />,
    },
  ];

  return (
    <Card
      size="small"
      style={{ borderLeft: '4px solid #1890ff', marginTop: 4 }}
      title={
        <span style={{ color: '#1890ff' }}>
          <ApartmentOutlined style={{ marginRight: 6 }} />
          Workflow
        </span>
      }
      extra={
        <Button size="small" icon={<ReloadOutlined />} onClick={handleRefresh} loading={loading}>
          Refresh
        </Button>
      }
    >
      <Tabs defaultActiveKey="status" type="card" size="small" items={tabItems} />
    </Card>
  );
};

/* ------------------------------------------------------------------ */
/*  Inner renderer — reads context from useRecord()                    */
/* ------------------------------------------------------------------ */

const InternalRenderer: React.FC<{ value?: string }> = ({ value }) => {
  const record = useRecord?.() ?? {};

  // Instance ID is the denormalized bw_workflow_instance_id written by writeBack
  const instanceId: string | undefined = record?.bw_workflow_instance_id
    ? String(record.bw_workflow_instance_id)
    : undefined;

  // Definition info — already denormalized on the record
  const definitionId: string | undefined = (record?.bw_definition_id as string) || (value as string) || undefined;
  const definitionName: string | undefined = record?.bw_definition_name as string | undefined;
  const definitionCode: string | undefined = record?.bw_definition_code as string | undefined;

  if (instanceId) {
    return <InstancePanel instanceId={instanceId} />;
  }

  if (definitionId || definitionName) {
    return (
      <DefinitionBadge definitionId={definitionId} definitionName={definitionName} definitionCode={definitionCode} />
    );
  }

  // No definition linked at all — should only appear if somehow someone added
  // the field to a collection without going through linkWorkflow
  return (
    <Card size="small" style={{ borderLeft: '4px solid #d9d9d9', marginTop: 4 }} bodyStyle={{ padding: '10px 14px' }}>
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        style={{ margin: 0 }}
        description={
          <Text type="secondary">
            No workflow definition is linked to this collection. Go to Collection Manager → Fields → Business Workflow
            to attach one.
          </Text>
        }
      />
    </Card>
  );
};

/* ------------------------------------------------------------------ */
/*  Exported Formily-connected component                               */
/* ------------------------------------------------------------------ */

export const BusinessWorkflowFieldRenderer = connect(InternalRenderer, mapReadPretty(InternalRenderer));

BusinessWorkflowFieldRenderer.displayName = 'BusinessWorkflowFieldRenderer';

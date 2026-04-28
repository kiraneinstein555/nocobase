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
 *
 * Data strategy:
 *   • reads instanceId from the form record context (useRecord) or from props
 *   • all API calls are internal — no prop drilling needed
 *   • refreshKey state drives re-render after transitions or lock toggle
 */

import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { Tabs, Empty, Spin, Divider, Typography } from 'antd';
import { DashboardOutlined, ApartmentOutlined } from '@ant-design/icons';
import { observer, useForm } from '@formily/react';
import { useRecord, useAPIClient, useRequest } from '@nocobase/client';
import { WorkflowFlowChart } from './WorkflowFlowChart';
import { StatePanel } from './StatePanel';
import { TransitionButtons } from './TransitionButtons';

const { Title } = Typography;

interface WorkflowRuntimePanelProps {
  /** Optional explicit instanceId — falls back to record.id from form context */
  instanceId?: string | number;
  /** Optional record data passed from BlockModel when useRecord() hook doesn't work */
  recordData?: any;
  /** Collection name for fetching record (e.g., "log_book_08") */
  collectionName?: string;
  /** Record ID for fetching record from API */
  recordId?: string | number;
}

export const WorkflowRuntimePanel: React.FC<WorkflowRuntimePanelProps> = observer(
  ({ instanceId: propId, recordData: propRecordData, collectionName: propCollectionName, recordId: propRecordId }) => {
    const record = useRecord();
    const form = useForm();
    const api = useAPIClient();
    const [refreshKey, setRefreshKey] = useState(0);
    const [fetchedRecord, setFetchedRecord] = useState<any>(undefined);
    const [fetchAttempt, setFetchAttempt] = useState(0);

    // Try multiple sources for form record data:
    // 1. useRecord() hook (standard NocoBase context)
    // 2. recordData prop (passed from BlockModel)
    // 3. form.values (from Formily form instance if available)
    // 4. fetchedRecord (fetched via API from collection/recordId)
    const formRecord = record || propRecordData || form?.values || fetchedRecord;

    const contextCollectionName =
      propCollectionName || formRecord?.__collectionName || formRecord?.collectionName || formRecord?.collection_name;
    const contextRecordId = propRecordId ?? formRecord?.id;
    const shouldFetchBusinessRecord =
      !!contextCollectionName && !!contextRecordId && contextCollectionName !== 'bw_runtime_instance';

    // Keep fetched record state scoped to current collection/record.
    useEffect(() => {
      setFetchedRecord(undefined);
      setFetchAttempt(0);
    }, [contextCollectionName, contextRecordId]);

    // Fetch business record by collection+id. Retry briefly when async server hooks
    // have not yet written bw_workflow_instance_id at first load.
    useEffect(() => {
      if (!shouldFetchBusinessRecord) return;
      let cancelled = false;
      let retryTimer: ReturnType<typeof setTimeout> | undefined;

      api
        .request({
          url: `/${contextCollectionName}:get`,
          params: {
            filterByTk: contextRecordId,
            appends: ['bw_definition', 'bw_version', 'bw_current_state', 'bw_started_by_user'],
          },
        })
        .then((res) => {
          const data = res.data?.data ?? res.data;
          if (cancelled) return;
          if (data && typeof data === 'object') {
            setFetchedRecord(data);
            if (!data.bw_workflow_instance_id && fetchAttempt < 6) {
              retryTimer = setTimeout(() => setFetchAttempt((prev) => prev + 1), 800);
            }
          }
        })
        .catch(() => {
          if (!cancelled && fetchAttempt < 6) {
            retryTimer = setTimeout(() => setFetchAttempt((prev) => prev + 1), 800);
          }
        });

      return () => {
        cancelled = true;
        if (retryTimer) clearTimeout(retryTimer);
      };
    }, [api, contextCollectionName, contextRecordId, fetchAttempt, shouldFetchBusinessRecord]);

    const isRuntimeInstanceRecord = useMemo(() => {
      if (contextCollectionName === 'bw_runtime_instance') return true;
      // Runtime instance rows always carry these runtime columns.
      return !!(formRecord?.record_id && formRecord?.collection_name);
    }, [contextCollectionName, formRecord]);

    // Resolution priority:
    // 1) prop instanceId
    // 2) formRecord.bw_workflow_instance_id
    // 3) formRecord.id (only when editing bw_runtime_instance itself)
    // 4) fetchedRecord.bw_workflow_instance_id
    const rawInstanceId: string | number | undefined =
      propId ??
      formRecord?.bw_workflow_instance_id ??
      (isRuntimeInstanceRecord ? formRecord?.id : undefined) ??
      fetchedRecord?.bw_workflow_instance_id;
    const instanceId: string | undefined = rawInstanceId != null ? String(rawInstanceId) : undefined;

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
          .then((res) => res.data?.data ?? res.data ?? {}),
      { ready: !!instanceId, refreshDeps: [instanceId, refreshKey] },
    );

    const instance = instanceData?.instance ?? null;
    const currentStateName: string = instance?.currentState?.name ?? '';
    const currentStateCode: string = instance?.currentState?.code ?? '';
    const currentStatus: string = instance?.status ?? '';
    const isLocked = !!instance?.is_locked;
    const isEndState = !!instance?.currentState?.is_end;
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
      return (
        <Empty
          style={{ padding: '24px 0' }}
          description={
            <div>
              <p>Workflow instance will be created automatically when you save this record.</p>
              <p style={{ fontSize: '12px', marginTop: '8px', color: '#999' }}>
                After saving, refresh to see the workflow panel with status and actions.
              </p>
            </div>
          }
        />
      );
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
              currentStateName={currentStateName}
              assignedGroupName={assignedGroupName}
              assignedToName={assignedToName}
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
  },
);

WorkflowRuntimePanel.displayName = 'WorkflowRuntimePanel';

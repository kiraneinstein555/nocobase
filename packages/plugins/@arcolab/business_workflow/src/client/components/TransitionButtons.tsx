/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * TransitionButtons
 *
 * Dynamic action buttons generated from bw_master_transition config.
 * Buttons appear based on what transitions are available from the current state.
 * Each button triggers executeTransition API call.
 *
 * Example: If current = Reviewer, shows: "Approve" (→Approver), "Send Back" (→Initiator), "Exception" (→Exception)
 */

import React, { useState, useCallback } from 'react';
import { Button, Space, Modal, Input, message, Tooltip, Switch, Divider, Spin } from 'antd';
import {
  SendOutlined,
  RollbackOutlined,
  CheckOutlined,
  WarningOutlined,
  StopOutlined,
  LockOutlined,
  UnlockOutlined,
} from '@ant-design/icons';
import { useAPIClient, useRequest } from '@nocobase/client';

interface AvailableTransition {
  transitionId: string;
  name: string;
  toStateId: string;
  toStateName: string;
  toStateCode: string;
  triggerType: string;
  isEndState: boolean;
}

interface AllowedAction {
  id: string;
  name: string;
}

// Pick a button style based on transition semantics
function getButtonStyle(t: AvailableTransition): {
  type: 'primary' | 'default' | 'dashed';
  danger: boolean;
  icon: React.ReactNode;
} {
  const code = t.toStateCode.toLowerCase();
  const name = t.name.toLowerCase();

  if (t.isEndState || code === 'closed' || name.includes('approve') || name.includes('close')) {
    return { type: 'primary', danger: false, icon: <CheckOutlined /> };
  }
  if (code === 'exception' || name.includes('exception')) {
    return { type: 'default', danger: true, icon: <WarningOutlined /> };
  }
  if (name.includes('send back') || name.includes('revert') || name.includes('reject') || name.includes('return')) {
    return { type: 'default', danger: false, icon: <RollbackOutlined /> };
  }
  // Forward transition (default)
  return { type: 'primary', danger: false, icon: <SendOutlined /> };
}

interface TransitionButtonsProps {
  instanceId: string;
  isLocked: boolean;
  currentStateName?: string;
  assignedGroupName?: string;
  assignedToName?: string;
  onTransitionComplete?: () => void;
  onLockToggle?: (locked: boolean) => void;
}

export const TransitionButtons: React.FC<TransitionButtonsProps> = ({
  instanceId,
  isLocked,
  currentStateName,
  assignedGroupName,
  assignedToName,
  onTransitionComplete,
  onLockToggle,
}) => {
  const api = useAPIClient();
  const [executing, setExecuting] = useState<string | null>(null);
  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [pendingTransition, setPendingTransition] = useState<AvailableTransition | null>(null);
  const [comment, setComment] = useState('');
  const [lockLoading, setLockLoading] = useState(false);

  const { data, loading, refresh } = useRequest<{
    transitions: AvailableTransition[];
    allowedActions: AllowedAction[];
  }>(
    () =>
      api.request({ url: 'bw_workflow:getAvailableTransitions', params: { instanceId } }).then((res) => {
        const payload = res.data?.data ?? res.data ?? {};
        return {
          transitions: payload.transitions ?? [],
          allowedActions: payload.allowedActions ?? null,
        };
      }),
    { ready: !!instanceId, refreshDeps: [instanceId] },
  );

  const transitions: AvailableTransition[] = data?.transitions || [];
  const allowedActions: AllowedAction[] | null = data?.allowedActions ?? null;
  const visibleActions = transitions.filter((action) => allowedActions?.some((a) => a.id === action.transitionId));

  const handleTransitionClick = useCallback((t: AvailableTransition) => {
    setPendingTransition(t);
    setComment('');
    setCommentModalOpen(true);
  }, []);

  const handleExecuteTransition = useCallback(async () => {
    if (!pendingTransition) return;

    setCommentModalOpen(false);
    setExecuting(pendingTransition.transitionId);

    try {
      const res = await api.request({
        url: 'bw_workflow:executeTransition',
        method: 'post',
        data: {
          instanceId,
          toStateId: pendingTransition.toStateId,
          comment: comment || undefined,
          triggerType: 'user',
        },
      });

      const result = res.data?.data ?? res.data;
      if (result?.success) {
        message.success(
          `Transitioned to "${pendingTransition.toStateName}"${
            pendingTransition.isEndState ? ' — Workflow Complete' : ''
          }`,
        );
        refresh();
        onTransitionComplete?.();
      } else {
        message.error(result?.error || 'Transition failed');
      }
    } catch (err: any) {
      const errMsg = err?.response?.data?.errors?.[0]?.message || err?.message || 'Transition failed';
      message.error(errMsg);
    } finally {
      setExecuting(null);
      setPendingTransition(null);
    }
  }, [pendingTransition, instanceId, comment, api, refresh, onTransitionComplete]);

  const handleLockToggle = useCallback(
    async (locked: boolean) => {
      setLockLoading(true);
      try {
        await api.request({
          url: 'bw_workflow:toggleLock',
          method: 'post',
          data: { instanceId, locked },
        });
        message.success(locked ? 'Instance locked' : 'Instance unlocked');
        refresh();
        onLockToggle?.(locked);
      } catch (err: any) {
        message.error(err?.message || 'Lock toggle failed');
      } finally {
        setLockLoading(false);
      }
    },
    [api, instanceId, refresh, onLockToggle],
  );

  if (loading) {
    return <Spin size="small" />;
  }

  if (!allowedActions) return null;

  const noActionsMessage = (
    <div style={{ color: '#8c8c8c', fontSize: 13, lineHeight: 1.6 }}>
      <div>You have completed your task.</div>
      {assignedGroupName ? <div>Waiting for {assignedGroupName}.</div> : null}
      <div>Current State: {currentStateName || 'Unknown'}</div>
    </div>
  );

  return (
    <div style={{ marginBottom: 16 }}>
      {/* Transition Buttons */}
      <Space wrap size="middle">
        {!isLocked && visibleActions.length === 0 && noActionsMessage}

        {isLocked && (
          <Tooltip title="Instance is locked — unlock to enable transitions">
            <Button icon={<StopOutlined />} disabled>
              Locked — No Actions Available
            </Button>
          </Tooltip>
        )}

        {!isLocked &&
          visibleActions.map((t) => {
            const style = getButtonStyle(t);
            return (
              <Tooltip key={t.transitionId} title={`${t.name} → ${t.toStateName}`}>
                <Button
                  type={style.type}
                  danger={style.danger}
                  icon={style.icon}
                  loading={executing === t.transitionId}
                  disabled={!!executing}
                  onClick={() => handleTransitionClick(t)}
                >
                  {t.name}
                </Button>
              </Tooltip>
            );
          })}

        {!isLocked && (
          <span style={{ color: visibleActions.length > 0 ? '#1677ff' : '#8c8c8c', fontSize: 12 }}>
            {visibleActions.length > 0 ? 'Your action required' : `Current State: ${currentStateName || 'Unknown'}`}
          </span>
        )}

        <Divider type="vertical" />

        {/* Lock Toggle */}
        <Space>
          {isLocked ? <LockOutlined style={{ color: '#ff4d4f' }} /> : <UnlockOutlined style={{ color: '#52c41a' }} />}
          <Switch
            checked={isLocked}
            onChange={handleLockToggle}
            loading={lockLoading}
            checkedChildren="Locked"
            unCheckedChildren="Unlocked"
            style={isLocked ? { backgroundColor: '#ff4d4f' } : {}}
          />
        </Space>
      </Space>

      {/* Comment Modal */}
      <Modal
        title={`Confirm: ${pendingTransition?.name || 'Transition'}`}
        open={commentModalOpen}
        onOk={handleExecuteTransition}
        onCancel={() => {
          setCommentModalOpen(false);
          setPendingTransition(null);
        }}
        okText="Execute"
        okButtonProps={{
          danger: pendingTransition?.toStateCode.toLowerCase() === 'exception',
        }}
      >
        <p>
          Transition to: <strong>{pendingTransition?.toStateName}</strong>
          {pendingTransition?.isEndState && (
            <span style={{ color: '#52c41a', marginLeft: 8 }}>(Final State — workflow will close)</span>
          )}
        </p>
        <Input.TextArea
          rows={3}
          placeholder="Add a comment (optional)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </Modal>
    </div>
  );
};

TransitionButtons.displayName = 'TransitionButtons';

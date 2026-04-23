/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * StatePanel
 *
 * Displays the current workflow state prominently with assignment info.
 * Shows: Current State, Status, Assigned Group, Assigned To, Lock status.
 */

import React from 'react';
import { Card, Tag, Descriptions, Badge } from 'antd';
import {
  LockOutlined,
  UnlockOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';

const STATUS_CONFIG: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
  in_progress: { color: 'processing', icon: <ClockCircleOutlined />, label: 'In Progress' },
  approved: { color: 'success', icon: <CheckCircleOutlined />, label: 'Approved / Closed' },
  rejected: { color: 'error', icon: <CloseCircleOutlined />, label: 'Rejected' },
  cancelled: { color: 'default', icon: <CloseCircleOutlined />, label: 'Cancelled' },
  exception: { color: 'warning', icon: <ExclamationCircleOutlined />, label: 'Exception' },
};

interface StatePanelProps {
  currentStateName: string;
  currentStateCode?: string;
  status: string;
  assignedGroupName?: string;
  assignedToName?: string;
  isLocked: boolean;
  isEndState?: boolean;
}

export const StatePanel: React.FC<StatePanelProps> = ({
  currentStateName,
  currentStateCode,
  status,
  assignedGroupName,
  assignedToName,
  isLocked,
  isEndState,
}) => {
  const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG.in_progress;

  return (
    <Card
      size="small"
      style={{
        marginBottom: 16,
        borderLeft: `4px solid ${isLocked ? '#ff4d4f' : isEndState ? '#52c41a' : '#1890ff'}`,
      }}
    >
      <Descriptions column={2} size="small" bordered={false}>
        <Descriptions.Item label="Current State" span={1}>
          <Tag color={isEndState ? 'green' : 'blue'} style={{ fontSize: 14, padding: '2px 12px', fontWeight: 600 }}>
            {currentStateName || 'Unknown'}
          </Tag>
          {currentStateCode && (
            <span style={{ color: '#8c8c8c', fontSize: 12, marginLeft: 4 }}>({currentStateCode})</span>
          )}
        </Descriptions.Item>

        <Descriptions.Item label="Status" span={1}>
          <Badge status={statusCfg.color as any} text={statusCfg.label} />
        </Descriptions.Item>

        <Descriptions.Item label="Assigned Group" span={1}>
          {assignedGroupName || <span style={{ color: '#d9d9d9' }}>Not assigned</span>}
        </Descriptions.Item>

        <Descriptions.Item label="Assigned To" span={1}>
          {assignedToName || <span style={{ color: '#d9d9d9' }}>Not assigned</span>}
        </Descriptions.Item>

        <Descriptions.Item label="Lock" span={2}>
          {isLocked ? (
            <Tag icon={<LockOutlined />} color="error">
              LOCKED — No transitions allowed
            </Tag>
          ) : (
            <Tag icon={<UnlockOutlined />} color="success">
              Unlocked
            </Tag>
          )}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

StatePanel.displayName = 'StatePanel';

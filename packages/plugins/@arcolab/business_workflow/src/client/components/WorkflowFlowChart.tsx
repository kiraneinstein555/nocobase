/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * WorkflowFlowChart
 *
 * Renders a visual workflow graph showing states as nodes and transitions as edges.
 * Pure React + SVG — no external graph library needed.
 *
 * Node colors:
 *   - Completed = green (#52c41a)
 *   - Current   = blue (#1890ff) with pulse animation
 *   - Pending   = gray (#d9d9d9)
 *
 * Edges show: actor name, timestamp, trigger type.
 */

import React, { useMemo } from 'react';
import { Spin, Empty, Tag, Typography } from 'antd';
import { CheckCircleFilled, ClockCircleFilled, MinusCircleFilled } from '@ant-design/icons';
import { useAPIClient, useRequest } from '@nocobase/client';

const { Text } = Typography;

interface StateNode {
  id: string;
  name: string;
  code: string;
  sequence: number;
  is_start: boolean;
  is_end: boolean;
  status: 'completed' | 'current' | 'pending';
}

interface TransitionEdge {
  id: string;
  from_state_id: string;
  to_state_id: string;
  trigger_type: string;
  comment?: string;
  createdAt: string;
  fromState?: { name: string };
  toState?: { name: string };
  user?: { nickname?: string; id: number };
}

interface MasterTransitionEdge {
  id: string;
  from_state_id: string;
  to_state_id: string;
  name?: string;
  trigger_type?: string;
  fromState?: { name: string };
  toState?: { name: string };
}

// ── Layout constants ──────────────────────────────────────────────────────
const NODE_W = 160;
const NODE_H = 60;
const H_GAP = 60;
const V_PADDING = 40;
const SVG_PADDING = 20;

const STATUS_COLORS: Record<string, { bg: string; border: string; text: string }> = {
  completed: { bg: '#f6ffed', border: '#52c41a', text: '#135200' },
  current: { bg: '#e6f4ff', border: '#1890ff', text: '#003a8c' },
  pending: { bg: '#fafafa', border: '#d9d9d9', text: '#8c8c8c' },
};

const STATUS_ICONS: Record<string, React.ReactNode> = {
  completed: <CheckCircleFilled style={{ color: '#52c41a', marginRight: 4 }} />,
  current: <ClockCircleFilled style={{ color: '#1890ff', marginRight: 4 }} />,
  pending: <MinusCircleFilled style={{ color: '#d9d9d9', marginRight: 4 }} />,
};

interface WorkflowFlowChartProps {
  instanceId: string;
}

export const WorkflowFlowChart: React.FC<WorkflowFlowChartProps> = ({ instanceId }) => {
  const api = useAPIClient();

  const { data, loading } = useRequest<{
    states: StateNode[];
    transitions: TransitionEdge[];
    masterTransitions: MasterTransitionEdge[];
    currentStateId: string;
    instance: any;
  }>(
    () => api.request({ url: 'bw_workflow:getFlowData', params: { instanceId } }).then((res) => res.data?.data || {}),
    { ready: !!instanceId, refreshDeps: [instanceId] },
  );

  const states: StateNode[] = useMemo(() => data?.states || [], [data]);
  const transitions: TransitionEdge[] = useMemo(() => data?.transitions || [], [data]);
  const masterTransitions: MasterTransitionEdge[] = useMemo(() => data?.masterTransitions || [], [data]);

  // Build a lookup map from transition edges: fromStateId → toStateId → transition[]
  const transitionMap = useMemo(() => {
    const map: Record<string, TransitionEdge[]> = {};
    for (const t of transitions) {
      const key = `${t.from_state_id}->${t.to_state_id}`;
      (map[key] = map[key] || []).push(t);
    }
    return map;
  }, [transitions]);

  // Layout: horizontal left-to-right, one node per column
  const nodePositions = useMemo(() => {
    const positions: Record<string, { x: number; y: number }> = {};
    states.forEach((s, i) => {
      positions[s.id] = {
        x: SVG_PADDING + i * (NODE_W + H_GAP),
        y: V_PADDING,
      };
    });
    return positions;
  }, [states]);

  // Build edge pairs from master transitions (design-time) if available,
  // otherwise fall back to consecutive state ordering.
  // Must be called before any early returns (Rules of Hooks).
  const edgePairs: Array<{ from: string; to: string; label?: string }> = useMemo(() => {
    if (masterTransitions.length > 0) {
      // Use design-time master transitions as the graph structure
      return masterTransitions.map((mt) => ({
        from: String(mt.from_state_id),
        to: String(mt.to_state_id),
        label: mt.name || mt.trigger_type || '',
      }));
    }
    // Fallback: consecutive state ordering
    const pairs: Array<{ from: string; to: string }> = [];
    for (let i = 0; i < states.length - 1; i++) {
      pairs.push({ from: String(states[i].id), to: String(states[i + 1].id) });
    }
    return pairs;
  }, [masterTransitions, states]);

  if (loading) {
    return <Spin tip="Loading workflow graph..." />;
  }

  if (!states.length) {
    return <Empty description="No states defined for this workflow version" />;
  }

  const svgWidth = SVG_PADDING * 2 + states.length * NODE_W + (states.length - 1) * H_GAP;
  const svgHeight = V_PADDING * 2 + NODE_H + 40; // extra for labels

  return (
    <div style={{ padding: '16px 0' }}>
      <div style={{ marginBottom: 12 }}>
        <Tag color="green">Completed</Tag>
        <Tag color="blue">Current</Tag>
        <Tag>Pending</Tag>
      </div>

      <div style={{ overflowX: 'auto', border: '1px solid #f0f0f0', borderRadius: 8, background: '#fff' }}>
        <svg width={svgWidth} height={svgHeight} style={{ display: 'block' }}>
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#999" />
            </marker>
          </defs>

          {/* Edges */}
          {edgePairs.map(({ from, to, label }) => {
            const fromPos = nodePositions[from];
            const toPos = nodePositions[to];
            if (!fromPos || !toPos) return null;

            const x1 = fromPos.x + NODE_W;
            const y1 = fromPos.y + NODE_H / 2;
            const x2 = toPos.x;
            const y2 = toPos.y + NODE_H / 2;

            const key = `${from}->${to}`;
            const edgeTransitions = transitionMap[key] || [];
            const hasTransition = edgeTransitions.length > 0;

            // Edge label: runtime actor if traversed, else master transition name
            const edgeLabel = hasTransition
              ? edgeTransitions[edgeTransitions.length - 1]?.user?.nickname ||
                edgeTransitions[edgeTransitions.length - 1]?.trigger_type ||
                ''
              : label || '';

            return (
              <g key={key}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={hasTransition ? '#52c41a' : '#d9d9d9'}
                  strokeWidth={hasTransition ? 2 : 1.5}
                  strokeDasharray={hasTransition ? 'none' : '5,5'}
                  markerEnd="url(#arrowhead)"
                />
                {edgeTransitions.length > 0 && (
                  <text x={(x1 + x2) / 2} y={y1 - 8} textAnchor="middle" fontSize="10" fill="#666">
                    {edgeLabel}
                  </text>
                )}
                {edgeTransitions.length === 0 && edgeLabel && (
                  <text x={(x1 + x2) / 2} y={y1 - 8} textAnchor="middle" fontSize="10" fill="#bbb" fontStyle="italic">
                    {edgeLabel}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nodes */}
          {states.map((state) => {
            const pos = nodePositions[state.id];
            if (!pos) return null;
            const colors = STATUS_COLORS[state.status] || STATUS_COLORS.pending;

            return (
              <g key={state.id}>
                <rect
                  x={pos.x}
                  y={pos.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={8}
                  ry={8}
                  fill={colors.bg}
                  stroke={colors.border}
                  strokeWidth={state.status === 'current' ? 2.5 : 1.5}
                />
                {/* State name */}
                <text
                  x={pos.x + NODE_W / 2}
                  y={pos.y + NODE_H / 2 - 6}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="600"
                  fill={colors.text}
                >
                  {state.name}
                </text>
                {/* State code + badge */}
                <text
                  x={pos.x + NODE_W / 2}
                  y={pos.y + NODE_H / 2 + 12}
                  textAnchor="middle"
                  fontSize="10"
                  fill={colors.text}
                  opacity={0.7}
                >
                  {state.code} {state.is_start ? '▶' : ''}
                  {state.is_end ? '■' : ''}
                </text>
                {/* Current state pulse indicator */}
                {state.status === 'current' && (
                  <circle cx={pos.x + NODE_W - 10} cy={pos.y + 10} r={4} fill="#1890ff">
                    <animate attributeName="r" values="3;5;3" dur="1.5s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="1;0.4;1" dur="1.5s" repeatCount="indefinite" />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Transition history table */}
      {transitions.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <Text strong style={{ display: 'block', marginBottom: 8 }}>
            Transition History
          </Text>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #f0f0f0', textAlign: 'left' }}>
                <th style={{ padding: '6px 8px' }}>From</th>
                <th style={{ padding: '6px 8px' }}>To</th>
                <th style={{ padding: '6px 8px' }}>Actor</th>
                <th style={{ padding: '6px 8px' }}>Trigger</th>
                <th style={{ padding: '6px 8px' }}>Comment</th>
                <th style={{ padding: '6px 8px' }}>Time</th>
              </tr>
            </thead>
            <tbody>
              {transitions.map((t) => (
                <tr key={t.id} style={{ borderBottom: '1px solid #fafafa' }}>
                  <td style={{ padding: '4px 8px' }}>{t.fromState?.name || t.from_state_id}</td>
                  <td style={{ padding: '4px 8px' }}>{t.toState?.name || t.to_state_id}</td>
                  <td style={{ padding: '4px 8px' }}>{t.user?.nickname || '-'}</td>
                  <td style={{ padding: '4px 8px' }}>
                    <Tag color={t.trigger_type === 'user' ? 'blue' : t.trigger_type === 'rule' ? 'orange' : 'default'}>
                      {t.trigger_type}
                    </Tag>
                  </td>
                  <td style={{ padding: '4px 8px' }}>{t.comment || '-'}</td>
                  <td style={{ padding: '4px 8px' }}>{t.createdAt ? new Date(t.createdAt).toLocaleString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

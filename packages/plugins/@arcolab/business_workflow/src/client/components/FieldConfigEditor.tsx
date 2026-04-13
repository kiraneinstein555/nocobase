/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * FieldConfigEditor
 *
 * Admin UI for configuring which business collection fields appear in the workflow UI.
 * Per-version configuration stored in bw_workflow_ui_config.
 *
 * Features:
 *   - Select a version → shows its linked collection's fields
 *   - Toggle visible / read-only per field
 *   - Custom label override
 *   - Drag-sort ordering (via sort_order number for now)
 *   - Save persists to bw_workflow_ui_config via bw_workflow:saveUiConfig
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, Empty, Input, InputNumber, message, Select, Space, Spin, Switch, Table, Typography } from 'antd';
import { SaveOutlined, ReloadOutlined, SettingOutlined } from '@ant-design/icons';
import { useAPIClient, useRequest } from '@nocobase/client';

const { Title, Text } = Typography;

interface FieldConfig {
  field_name: string;
  title: string;
  type: string;
  visible: boolean;
  sort_order: number;
  read_only: boolean;
  custom_label: string;
}

interface VersionOption {
  id: string;
  version_number: string;
  definition?: { name?: string };
  definition_id?: string;
}

export const FieldConfigEditor: React.FC = () => {
  const api = useAPIClient();
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [collectionName, setCollectionName] = useState<string | null>(null);
  const [fieldConfigs, setFieldConfigs] = useState<FieldConfig[]>([]);
  const [saving, setSaving] = useState(false);

  // Fetch available versions
  const { data: versionsData, loading: versionsLoading } = useRequest<VersionOption[]>(() =>
    api.request({ url: 'bw_master_version:list', params: { pageSize: 200, appends: ['definition'] } }).then((res) => {
      const items = res.data?.data?.data || res.data?.data || [];
      return Array.isArray(items) ? items : [];
    }),
  );

  const versions: VersionOption[] = useMemo(() => (Array.isArray(versionsData) ? versionsData : []), [versionsData]);

  // When a version is selected, find its collection_name from existing instances
  useEffect(() => {
    if (!selectedVersionId) {
      setCollectionName(null);
      setFieldConfigs([]);
      return;
    }

    // Find collection_name from runtime instances that use this version
    api
      .request({
        url: 'bw_runtime_instance:list',
        params: { filter: { version_id: selectedVersionId }, pageSize: 1 },
      })
      .then((res) => {
        const items = res.data?.data?.data || res.data?.data || [];
        const firstInstance = Array.isArray(items) ? items[0] : null;
        const cn = firstInstance?.collection_name || null;
        setCollectionName(cn);
      })
      .catch(() => setCollectionName(null));
  }, [selectedVersionId, api]);

  // Fetch collection fields + existing UI config when collectionName changes
  useEffect(() => {
    if (!collectionName || !selectedVersionId) {
      setFieldConfigs([]);
      return;
    }

    void Promise.all([
      api
        .request({ url: 'bw_workflow:getCollectionFields', params: { collectionName } })
        .then((res) => res.data?.data?.fields || []),
      api
        .request({
          url: 'bw_workflow:getUiConfig',
          params: { versionId: selectedVersionId, collectionName },
        })
        .then((res) => res.data?.data?.configs || []),
    ]).then(([fields, configs]) => {
      // Build lookup from existing config
      const configMap = new Map<string, any>();
      for (const c of configs) {
        configMap.set(c.field_name, c);
      }

      // Merge: field schema + existing config (or defaults)
      const merged: FieldConfig[] = fields
        .filter(
          (f: any) =>
            !f.name.startsWith('bw_') &&
            !['id', 'createdAt', 'updatedAt', 'createdById', 'updatedById'].includes(f.name),
        )
        .map((f: any, idx: number) => {
          const existing = configMap.get(f.name);
          return {
            field_name: f.name,
            title: f.title || f.name,
            type: f.type || 'string',
            visible: existing ? existing.visible : true,
            sort_order: existing ? existing.sort_order : idx,
            read_only: existing ? existing.read_only : false,
            custom_label: existing ? existing.custom_label || '' : '',
          };
        })
        .sort((a: FieldConfig, b: FieldConfig) => a.sort_order - b.sort_order);

      setFieldConfigs(merged);
    });
  }, [collectionName, selectedVersionId, api]);

  const handleSave = useCallback(async () => {
    if (!selectedVersionId || !collectionName) return;
    setSaving(true);
    try {
      await api.request({
        url: 'bw_workflow:saveUiConfig',
        method: 'post',
        data: {
          versionId: selectedVersionId,
          collectionName,
          fields: fieldConfigs.map((f) => ({
            field_name: f.field_name,
            visible: f.visible,
            sort_order: f.sort_order,
            read_only: f.read_only,
            custom_label: f.custom_label || null,
          })),
        },
      });
      message.success('UI configuration saved');
    } catch (err: any) {
      message.error(err?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  }, [api, selectedVersionId, collectionName, fieldConfigs]);

  const updateField = useCallback((fieldName: string, key: keyof FieldConfig, value: any) => {
    setFieldConfigs((prev) => prev.map((f) => (f.field_name === fieldName ? { ...f, [key]: value } : f)));
  }, []);

  const columns = useMemo(
    () => [
      {
        title: 'Order',
        dataIndex: 'sort_order',
        width: 80,
        render: (val: number, record: FieldConfig) => (
          <InputNumber
            value={val}
            min={0}
            size="small"
            style={{ width: 60 }}
            onChange={(v) => updateField(record.field_name, 'sort_order', v ?? 0)}
          />
        ),
      },
      {
        title: 'Field',
        dataIndex: 'field_name',
        width: 150,
        render: (val: string, record: FieldConfig) => (
          <div>
            <Text strong>{val}</Text>
            <br />
            <Text type="secondary" style={{ fontSize: 11 }}>
              {record.type}
            </Text>
          </div>
        ),
      },
      {
        title: 'Original Label',
        dataIndex: 'title',
        width: 150,
      },
      {
        title: 'Custom Label',
        dataIndex: 'custom_label',
        width: 180,
        render: (val: string, record: FieldConfig) => (
          <Input
            value={val}
            size="small"
            placeholder={record.title}
            onChange={(e) => updateField(record.field_name, 'custom_label', e.target.value)}
          />
        ),
      },
      {
        title: 'Visible',
        dataIndex: 'visible',
        width: 80,
        render: (val: boolean, record: FieldConfig) => (
          <Switch checked={val} size="small" onChange={(v) => updateField(record.field_name, 'visible', v)} />
        ),
      },
      {
        title: 'Read Only',
        dataIndex: 'read_only',
        width: 90,
        render: (val: boolean, record: FieldConfig) => (
          <Switch checked={val} size="small" onChange={(v) => updateField(record.field_name, 'read_only', v)} />
        ),
      },
    ],
    [updateField],
  );

  const versionOptions = useMemo(
    () =>
      versions.map((v) => ({
        label: `${v.definition?.name || v.definition_id || '?'} — v${v.version_number}`,
        value: v.id,
      })),
    [versions],
  );

  return (
    <Card
      title={
        <Space>
          <SettingOutlined />
          <span>Workflow UI Field Configuration</span>
        </Space>
      }
      extra={
        <Space>
          <Select
            loading={versionsLoading}
            placeholder="Select Version"
            options={versionOptions}
            value={selectedVersionId}
            onChange={setSelectedVersionId}
            style={{ width: 280 }}
            showSearch
            optionFilterProp="label"
            allowClear
          />
          <Button
            type="primary"
            icon={<SaveOutlined />}
            onClick={handleSave}
            loading={saving}
            disabled={!selectedVersionId || !collectionName || !fieldConfigs.length}
          >
            Save
          </Button>
        </Space>
      }
    >
      {!selectedVersionId && <Empty description="Select a workflow version to configure its UI fields" />}

      {selectedVersionId && !collectionName && (
        <Empty description="No business collection linked to this version yet. Create an instance first." />
      )}

      {selectedVersionId && collectionName && (
        <>
          <div style={{ marginBottom: 12 }}>
            <Text type="secondary">
              Collection: <Text strong>{collectionName}</Text> &middot; {fieldConfigs.length} field(s)
            </Text>
          </div>
          <Table
            dataSource={fieldConfigs}
            columns={columns}
            rowKey="field_name"
            size="small"
            pagination={false}
            bordered
          />
        </>
      )}
    </Card>
  );
};

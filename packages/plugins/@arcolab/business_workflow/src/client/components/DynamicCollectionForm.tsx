/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * DynamicCollectionForm
 *
 * Fully dynamic form driven by backend metadata.
 * Renders ALL fields from the business collection:
 *   - Scalar fields: Input, InputNumber, DatePicker, Switch, Select (enum), Textarea
 *   - BelongsTo fields: Select dropdown with options lazy-loaded from listTargetOptions
 *   - bw_* workflow fields: shown read-only in a separate "Workflow Info" section
 *
 * Supports CREATE and EDIT modes.
 * On save, calls bw_workflow:updateLinkedRecord, waits for writeBack sync, then re-fetches.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  Switch,
  Spin,
  Empty,
  Button,
  message,
  Typography,
  Descriptions,
  Divider,
} from 'antd';
import { SaveOutlined, ReloadOutlined, PlusOutlined } from '@ant-design/icons';
import { useAPIClient, useRequest } from '@nocobase/client';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

interface FieldDef {
  name: string;
  type: string;
  interface?: string;
  title: string;
  uiSchema?: any;
  target?: string;
  foreignKey?: string;
  targetKey?: string;
  _readOnly?: boolean;
  _sortOrder?: number;
}

/* ------------------------------------------------------------------ */
/*  BelongsToSelect — lazy-loaded dropdown for association fields      */
/* ------------------------------------------------------------------ */

const BelongsToSelect: React.FC<{
  target: string;
  value?: any;
  onChange?: (val: any) => void;
  disabled?: boolean;
  placeholder?: string;
}> = ({ target, value, onChange, disabled, placeholder }) => {
  const api = useAPIClient();
  const { data, loading } = useRequest<{ options: { value: any; label: string }[] }>(
    () =>
      api
        .request({ url: 'bw_workflow:listTargetOptions', params: { target } })
        .then((res) => res.data?.data || { options: [] }),
    { refreshDeps: [target] },
  );

  return (
    <Select
      showSearch
      allowClear
      optionFilterProp="label"
      loading={loading}
      options={data?.options || []}
      value={value}
      onChange={onChange}
      disabled={disabled}
      placeholder={placeholder || `Select ${target}`}
      style={{ width: '100%' }}
    />
  );
};

/* ------------------------------------------------------------------ */
/*  Field → Form control mapping                                       */
/* ------------------------------------------------------------------ */

function renderFormField(field: FieldDef, readOnly: boolean) {
  const { type, interface: iface, uiSchema, target } = field;
  const enumValues = uiSchema?.enum;

  // BelongsTo → lazy-loaded Select
  if (type === 'belongsTo' && target) {
    return <BelongsToSelect target={target} disabled={readOnly} placeholder={`Select ${field.title}`} />;
  }

  // Select fields (interface = select, or has enum)
  if (iface === 'select' || (enumValues && Array.isArray(enumValues))) {
    const options = enumValues?.map((e: any) =>
      typeof e === 'string' ? { label: e, value: e } : { label: e.label, value: e.value },
    );
    return <Select options={options} allowClear disabled={readOnly} placeholder={`Select ${field.title}`} />;
  }

  // Boolean / checkbox / switch
  if (type === 'boolean' || iface === 'checkbox' || iface === 'switch') {
    return <Switch disabled={readOnly} />;
  }

  // Number types
  if (type === 'integer' || type === 'float' || type === 'double' || iface === 'integer' || iface === 'number') {
    return <InputNumber style={{ width: '100%' }} disabled={readOnly} />;
  }

  // Date / datetime
  if (type === 'date' || type === 'datetime' || iface === 'datetime' || iface === 'date') {
    return (
      <DatePicker
        showTime={type === 'datetime' || iface === 'datetime'}
        style={{ width: '100%' }}
        disabled={readOnly}
      />
    );
  }

  // JSON / textarea
  if (type === 'json' || type === 'text' || iface === 'textarea' || iface === 'json') {
    return <Input.TextArea rows={3} disabled={readOnly} />;
  }

  // hasMany / belongsToMany — read-only for now
  if (type === 'hasOne' || type === 'hasMany' || type === 'belongsToMany') {
    return <Input disabled placeholder={`Association → ${target || 'related'}`} />;
  }

  // Default: text input
  return <Input disabled={readOnly} />;
}

/* ------------------------------------------------------------------ */
/*  Normalise DB values → antd form values                             */
/* ------------------------------------------------------------------ */

function normalizeValues(record: Record<string, any>, fields: FieldDef[]): Record<string, any> {
  if (!record) return {};
  const result: Record<string, any> = {};
  for (const field of fields) {
    // For belongsTo, use the FK column value so the Select gets the ID
    const key = field.type === 'belongsTo' && field.foreignKey ? field.foreignKey : field.name;
    const val = record[key];
    if (val == null) {
      result[key] = val;
      continue;
    }
    if (field.type === 'date' || field.type === 'datetime' || field.interface === 'datetime') {
      result[key] = dayjs(val);
    } else {
      result[key] = val;
    }
  }
  return result;
}

/* ------------------------------------------------------------------ */
/*  Serialise form values → API payload                                */
/* ------------------------------------------------------------------ */

function serializeValues(values: Record<string, any>): Record<string, any> {
  const payload: Record<string, any> = {};
  for (const [key, val] of Object.entries(values)) {
    if (val && typeof (val as any).toISOString === 'function') {
      payload[key] = (val as any).toISOString();
    } else {
      payload[key] = val;
    }
  }
  return payload;
}

/* ------------------------------------------------------------------ */
/*  Workflow info labels                                                */
/* ------------------------------------------------------------------ */

const BW_LABEL: Record<string, string> = {
  bw_status: 'Status',
  bw_current_state_name: 'Current State',
  bw_definition_id: 'Definition',
  bw_version_id: 'Version',
  bw_instance_id: 'Instance',
};

/* ================================================================== */
/*  DynamicCollectionForm                                              */
/* ================================================================== */

interface DynamicCollectionFormProps {
  instanceId: string;
  collectionName?: string;
  /** Optional versionId — reads bw_workflow_ui_config for field visibility/ordering */
  versionId?: string;
  /** 'edit' (default) or 'create' */
  mode?: 'edit' | 'create';
  /** Called after a successful save in create mode (receives the new record) */
  onCreated?: (record: any) => void;
}

export const DynamicCollectionForm: React.FC<DynamicCollectionFormProps> = ({
  instanceId,
  collectionName,
  versionId,
  mode = 'edit',
  onCreated,
}) => {
  const api = useAPIClient();
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  /* ---------- Fetch collection fields ---------- */

  const { data: schemaData, loading: schemaLoading } = useRequest<{ fields: FieldDef[] }>(
    () =>
      api
        .request({ url: 'bw_workflow:getCollectionFields', params: { collectionName } })
        .then((res) => res.data?.data || { fields: [] }),
    { ready: !!collectionName, refreshDeps: [collectionName] },
  );

  /* ---------- Fetch UI config ---------- */

  const { data: uiConfigData } = useRequest<{ configs: any[] }>(
    () =>
      api
        .request({ url: 'bw_workflow:getUiConfig', params: { versionId, collectionName } })
        .then((res) => res.data?.data || { configs: [] }),
    { ready: !!versionId && !!collectionName, refreshDeps: [versionId, collectionName] },
  );

  /* ---------- Fetch linked record (edit mode only) ---------- */

  const {
    data: linkedData,
    loading: recordLoading,
    refresh: refreshRecord,
  } = useRequest<{ linkedRecord: any; instance: any }>(
    () =>
      api.request({ url: 'bw_workflow:getLinkedRecord', params: { instanceId } }).then((res) => res.data?.data || {}),
    {
      ready: !!instanceId && mode === 'edit',
      refreshDeps: [instanceId],
    },
  );

  // Populate form when linked record arrives
  useEffect(() => {
    if (mode !== 'edit' || !linkedData?.linkedRecord || !schemaData?.fields) return;
    form.setFieldsValue(normalizeValues(linkedData.linkedRecord, schemaData.fields));
  }, [linkedData, schemaData, form, mode]);

  /* ---------- Split fields into workflow-info vs editable ---------- */

  const { workflowFields, editableFields } = useMemo(() => {
    const all = schemaData?.fields || [];
    const wf: FieldDef[] = [];
    const editable: FieldDef[] = [];

    for (const f of all) {
      // Skip system internals
      if (['id', 'createdAt', 'updatedAt', 'createdById', 'updatedById'].includes(f.name)) continue;
      // Sort bw_* scalar fields into workflow info
      if (f.name.startsWith('bw_') && f.type !== 'belongsTo') {
        wf.push(f);
        continue;
      }
      // BelongsTo with bw_ FK (injected associations) → workflow info read-only
      if (f.type === 'belongsTo' && f.foreignKey?.startsWith('bw_')) {
        wf.push(f);
        continue;
      }
      editable.push(f);
    }

    // Apply UI config visibility / ordering / labels
    const configs = uiConfigData?.configs;
    let finalEditable = editable;

    if (configs && configs.length > 0) {
      const configMap = new Map<string, any>();
      for (const c of configs) configMap.set(c.field_name, c);

      finalEditable = editable
        .map((f) => {
          const cfg = configMap.get(f.name);
          if (cfg && !cfg.visible) return null;
          return {
            ...f,
            title: cfg?.custom_label || f.title,
            _readOnly: cfg?.read_only ?? false,
            _sortOrder: cfg?.sort_order ?? 999,
          };
        })
        .filter(Boolean) as FieldDef[];

      finalEditable.sort((a, b) => (a._sortOrder ?? 999) - (b._sortOrder ?? 999));
    }

    return { workflowFields: wf, editableFields: finalEditable };
  }, [schemaData, uiConfigData]);

  /* ---------- Save handler ---------- */

  const handleSave = useCallback(async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      const payload = serializeValues(values);

      await api.request({
        url: 'bw_workflow:updateLinkedRecord',
        method: 'post',
        data: { instanceId, values: payload },
      });

      message.success('Record updated');

      // Wait briefly for writeBack sync, then re-fetch
      setTimeout(() => {
        refreshRecord();
        setSaving(false);
      }, 600);
    } catch (err: any) {
      setSaving(false);
      if (err?.errorFields) return;
      message.error(err?.message || 'Failed to update record');
    }
  }, [api, form, instanceId, refreshRecord]);

  const handleCreate = useCallback(async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      const payload = serializeValues(values);

      const res = await api.request({
        url: `${collectionName}:create`,
        method: 'post',
        data: payload,
      });

      message.success('Record created');
      setSaving(false);
      onCreated?.(res.data?.data);
    } catch (err: any) {
      setSaving(false);
      if (err?.errorFields) return;
      message.error(err?.message || 'Failed to create record');
    }
  }, [api, form, collectionName, onCreated]);

  /* ---------- Render ---------- */

  if (!collectionName) {
    return <Empty description="No collection linked to this instance" />;
  }

  if (schemaLoading || (mode === 'edit' && recordLoading)) {
    return <Spin tip="Loading..." />;
  }

  if (!editableFields.length && !workflowFields.length) {
    return <Empty description={`No fields found in "${collectionName}"`} />;
  }

  const record = linkedData?.linkedRecord || {};

  return (
    <div style={{ padding: '16px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={5} style={{ margin: 0 }}>
          {collectionName} — {mode === 'create' ? 'New Record' : `Record #${record.id ?? ''}`}
        </Title>
        <div>
          {mode === 'edit' && (
            <Button icon={<ReloadOutlined />} onClick={refreshRecord} disabled={saving} style={{ marginRight: 8 }}>
              Refresh
            </Button>
          )}
          <Button
            type="primary"
            icon={mode === 'create' ? <PlusOutlined /> : <SaveOutlined />}
            onClick={mode === 'create' ? handleCreate : handleSave}
            loading={saving}
          >
            {mode === 'create' ? 'Create' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Workflow Info (read-only) */}
      {mode === 'edit' && workflowFields.length > 0 && (
        <>
          <Descriptions
            size="small"
            column={2}
            bordered
            title={<Text type="secondary">Workflow Info</Text>}
            style={{ marginBottom: 16 }}
          >
            {workflowFields.map((f) => (
              <Descriptions.Item key={f.name} label={BW_LABEL[f.name] || f.title}>
                {String(record[f.name] ?? '—')}
              </Descriptions.Item>
            ))}
          </Descriptions>
          <Divider style={{ margin: '8px 0 16px' }} />
        </>
      )}

      {/* Editable Fields */}
      {editableFields.length > 0 && (
        <Form form={form} layout="vertical" size="small">
          {editableFields.map((field) => {
            const isBoolean =
              field.type === 'boolean' || field.interface === 'checkbox' || field.interface === 'switch';
            const isReadOnly = field._readOnly === true;
            // For belongsTo, bind form field to the FK column so the Select value is the FK
            const formFieldName = field.type === 'belongsTo' && field.foreignKey ? field.foreignKey : field.name;

            return (
              <Form.Item
                key={formFieldName}
                name={formFieldName}
                label={<Text strong>{field.title}</Text>}
                valuePropName={isBoolean ? 'checked' : 'value'}
              >
                {renderFormField(field, isReadOnly)}
              </Form.Item>
            );
          })}
        </Form>
      )}
    </div>
  );
};

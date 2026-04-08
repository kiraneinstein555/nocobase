/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React from 'react';
import { Select } from 'antd';
import { useField } from '@formily/react';
import { useAPIClient, useRequest } from '@nocobase/client';

interface CollectionOption {
  label: string;
  value: string;
}

/**
 * CollectionNameSelect
 *
 * A dynamic dropdown for selecting a business collection to attach to a workflow instance.
 * Used in bw_runtime_instance.collection_name for Dry-Run and Enforced configuration.
 *
 * - Edit mode: Fetches available business collections from the server and renders a Select
 * - Read-pretty mode (table view): Shows the stored value as plain text — no API call
 *
 * The server-side filter (bw_workflow:listCollections) excludes:
 *   - All bw_* and nocobase_* prefixed collections (plugin internals)
 *   - Known system tables (users, roles, etc.)
 * And includes:
 *   - Collections with workflow_enabled: true
 *   - User-created collections that have a meaningful title
 */
export const CollectionNameSelect: React.FC<{
  value?: string;
  onChange?: (v: string) => void;
  [key: string]: any;
}> = (props) => {
  const { value, onChange } = props;
  const field = useField<any>();
  const api = useAPIClient();

  // Only fetch in edit mode — avoids N API calls in table rows
  // NocoBase always wraps ctx.body in {"data": ...}, so we unwrap it here.
  const { data, loading } = useRequest<CollectionOption[]>(
    () =>
      api.request({ url: 'bw_workflow:listCollections' }).then((res) => {
        const body = res.data;
        return Array.isArray(body?.data) ? body.data : [];
      }),
    { ready: !field.readPretty },
  );

  // Table / read-only view: plain span text to avoid <div> inside <table> warning
  if (field.readPretty) {
    return <span>{value || '-'}</span>;
  }

  return (
    <Select
      loading={loading}
      value={value}
      onChange={onChange}
      options={Array.isArray(data) ? data : []}
      showSearch
      optionFilterProp="label"
      placeholder="Select a business collection"
      allowClear
      style={{ width: '100%' }}
    />
  );
};

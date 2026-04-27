/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React, { useEffect, useState } from 'react';
import { Select, Spin } from 'antd';
import { connect, mapReadPretty } from '@formily/react';
import { useAPIClient } from '@nocobase/client';

interface WorkflowOption {
  value: string;
  label: string;
}

const InternalSelect: React.FC<{
  value?: string;
  onChange?: (v: string) => void;
}> = ({ value, onChange, ...rest }) => {
  const api = useAPIClient();
  const [options, setOptions] = useState<WorkflowOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .request({
        url: 'bw_workflow:listTargetOptions',
        params: {
          target: 'bw_master_definition',
          labelField: 'name',
          filter: {
            is_active: true,
          },
        },
      })
      .then((res: any) => {
        if (cancelled) return;
        const opts: WorkflowOption[] = res?.data?.data?.options || res?.data?.options || [];
        setOptions(opts);
      })
      .catch(() => {
        /* best effort */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  return (
    <Select
      showSearch
      allowClear
      placeholder="Select a workflow definition"
      optionFilterProp="label"
      loading={loading}
      notFoundContent={loading ? <Spin size="small" /> : 'No workflows found'}
      options={options}
      value={value}
      onChange={onChange}
      {...rest}
    />
  );
};

const ReadPretty: React.FC<{ value?: string }> = ({ value }) => {
  const api = useAPIClient();
  const [label, setLabel] = useState<string>(value || '');

  useEffect(() => {
    if (!value) return;
    let cancelled = false;
    api
      .request({
        url: 'bw_workflow:listTargetOptions',
        params: {
          target: 'bw_master_definition',
          labelField: 'name',
          filter: {
            is_active: true,
          },
        },
      })
      .then((res: any) => {
        if (cancelled) return;
        const opts: WorkflowOption[] = res?.data?.data?.options || res?.data?.options || [];
        const match = opts.find((o) => o.value === value);
        if (match) setLabel(match.label);
      })
      .catch(() => {
        /* best effort */
      });
    return () => {
      cancelled = true;
    };
  }, [api, value]);

  return <span>{label || value || '-'}</span>;
};

export const WorkflowDefinitionSelect = connect(InternalSelect, mapReadPretty(ReadPretty));

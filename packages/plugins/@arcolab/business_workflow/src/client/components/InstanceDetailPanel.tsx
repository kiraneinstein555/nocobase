/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

/**
 * InstanceDetailPanel
 *
 * A panel that shows inside the Instance Edit drawer, below the standard form.
 * Contains two sections:
 *   1. Workflow Flow Chart — visual graph of states + transitions
 *   2. Linked Record Form — dynamic fields from the business collection
 *
 * Both sections auto-detect the instanceId from the current record context.
 */

import React, { useMemo } from 'react';
import { Collapse, Empty } from 'antd';
import { ApartmentOutlined, FormOutlined } from '@ant-design/icons';
import { observer, useField } from '@formily/react';
import { useRecord } from '@nocobase/client';
import { DynamicCollectionForm } from './DynamicCollectionForm';
import { WorkflowFlowChart } from './WorkflowFlowChart';

/**
 * Reads the current record from the FormBlockProvider context.
 * Works inside both View and Edit form contexts.
 */
export const InstanceDetailPanel: React.FC = observer(() => {
  const record = useRecord();

  const instanceId = record?.id;
  const collectionName = record?.collection_name;
  const versionId = record?.version_id;

  if (!instanceId) {
    return <Empty description="Save the instance first to see workflow details" />;
  }

  const items = useMemo(
    () => [
      {
        key: 'flowChart',
        label: (
          <span>
            <ApartmentOutlined style={{ marginRight: 6 }} />
            Workflow Flow Chart
          </span>
        ),
        children: <WorkflowFlowChart instanceId={instanceId} />,
      },
      ...(collectionName
        ? [
            {
              key: 'linkedRecord',
              label: (
                <span>
                  <FormOutlined style={{ marginRight: 6 }} />
                  Linked Record: {collectionName}
                </span>
              ),
              children: (
                <DynamicCollectionForm instanceId={instanceId} collectionName={collectionName} versionId={versionId} />
              ),
            },
          ]
        : []),
    ],
    [instanceId, collectionName, versionId],
  );

  return (
    <div style={{ marginTop: 16 }}>
      <Collapse defaultActiveKey={['flowChart', 'linkedRecord']} items={items} />
    </div>
  );
});

InstanceDetailPanel.displayName = 'InstanceDetailPanel';

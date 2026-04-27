import React, { useState } from 'react';
import { Button, Modal, Tooltip } from 'antd';
import { useCollection, useRecord } from '@nocobase/client';
import { WorkflowRuntimePanel } from './WorkflowRuntimePanel';

export const WorkflowRowAction: React.FC = () => {
  const record = useRecord() as any;
  const collection = useCollection() as any;
  const [open, setOpen] = useState(false);
  const instanceId = record?.bw_workflow_instance_id;
  const workflowEnabled =
    typeof collection?.getField === 'function'
      ? !!collection.getField('bw_master_definition')
      : !!collection?.fields?.some?.((f: any) => f?.name === 'bw_master_definition');

  if (!workflowEnabled) {
    return null;
  }

  const disabled = !instanceId;

  return (
    <>
      <Tooltip title={disabled ? 'Workflow not started yet' : undefined}>
        <Button type="link" disabled={disabled} onClick={() => setOpen(true)}>
          View Workflow
        </Button>
      </Tooltip>
      <Modal open={open} onCancel={() => setOpen(false)} footer={null} width={960} title="Workflow" destroyOnClose>
        {instanceId ? <WorkflowRuntimePanel instanceId={instanceId} /> : <p>Workflow not started yet.</p>}
      </Modal>
    </>
  );
};

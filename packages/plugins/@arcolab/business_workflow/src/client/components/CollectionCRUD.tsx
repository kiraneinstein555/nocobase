/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React, { useMemo } from 'react';
import { createForm } from '@formily/core';
import { useForm } from '@formily/react';
import {
  ExtendCollectionsProvider,
  SchemaComponent,
  SchemaComponentContext,
  useSchemaComponentContext,
  useActionContext,
  useCollection,
  useCollectionRecordData,
  useDataBlockRequest,
  useDataBlockResource,
  useDestroyActionProps,
  useFilterActionProps,
  useRefreshActionProps,
  useBulkDestroyActionProps,
} from '@nocobase/client';
import { App } from 'antd';
import { createCrudSchema, CrudField } from '../schemas/crudSchema';
import { WorkflowRowAction } from './WorkflowRowAction';

const useCancelActionProps = () => {
  const { setVisible } = useActionContext();
  const form = useForm();
  return {
    type: 'default' as const,
    onClick() {
      setVisible(false);
      form.reset();
    },
  };
};

/**
 * Custom submit hook matching the exact @nocobase/plugin-users pattern.
 * Uses useDataBlockResource() and useDataBlockRequest() which are robust
 * and do not depend on the legacy BlockRequestContext.
 */
const useSubmitActionProps = () => {
  const { setVisible, setSubmitted } = useActionContext();
  const { message } = App.useApp();
  const form = useForm();
  const resource = useDataBlockResource();
  const { refresh } = useDataBlockRequest() || {};
  const collection = useCollection();

  return {
    type: 'primary' as const,
    htmlType: 'submit' as const,
    async onClick() {
      await form.submit();
      const values = form.values;
      const filterTargetKey = collection?.filterTargetKey || 'id';
      if (values[filterTargetKey]) {
        await resource.update({
          values,
          filterByTk: values[filterTargetKey],
        });
      } else {
        await resource.create({ values });
      }
      refresh?.();
      setSubmitted?.(true);
      message.success('Saved successfully');
      setVisible(false);
      form.reset();
    },
  };
};

/**
 * Provides the form instance pre-populated with record data for edit forms.
 * Used as x-use-decorator-props on FormV2 in the edit drawer.
 */
const useEditFormProps = () => {
  const recordData = useCollectionRecordData();
  const form = useMemo(
    () =>
      createForm({
        initialValues: recordData,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [recordData],
  );
  return { form };
};

const useCreateFormProps = () => {
  const form = useMemo(() => createForm(), []);
  return { form };
};

const FilterAction = () => {
  const scCtx = useSchemaComponentContext();
  return (
    <SchemaComponentContext.Provider value={{ ...scCtx, designable: false }}>
      <SchemaComponent
        schema={{
          type: 'void',
          properties: {
            filter: {
              type: 'void',
              title: '{{ t("Filter") }}',
              'x-action': 'filter',
              'x-component': 'Filter.Action',
              'x-use-component-props': 'useFilterActionProps',
              'x-component-props': { icon: 'FilterOutlined' },
            },
          },
        }}
      />
    </SchemaComponentContext.Provider>
  );
};

interface CollectionCRUDProps {
  collectionName: string;
  collections: any[];
  fields: CrudField[];
  /** Optional component rendered below the edit form (e.g. InstanceDetailPanel) */
  EditDetailPanel?: React.ComponentType;
}

export const CollectionCRUD: React.FC<CollectionCRUDProps> = ({
  collectionName,
  collections,
  fields,
  EditDetailPanel,
}) => {
  const schema = useMemo(
    () => createCrudSchema(collectionName, fields, { hasDetailPanel: !!EditDetailPanel }),
    [collectionName, fields, EditDetailPanel],
  );

  // Fallback for DetailPanel — renders nothing if not provided
  const DetailPanel = useMemo(() => EditDetailPanel || (() => null), [EditDetailPanel]);

  return (
    <ExtendCollectionsProvider collections={collections}>
      <SchemaComponent
        schema={schema}
        scope={{
          useCancelActionProps,
          useSubmitActionProps,
          useCreateFormProps,
          useEditFormProps,
          useDestroyActionProps,
          useBulkDestroyActionProps,
          useRefreshActionProps,
          useFilterActionProps,
        }}
        components={{
          FilterAction,
          DetailPanel,
          WorkflowRowAction,
        }}
      />
    </ExtendCollectionsProvider>
  );
};

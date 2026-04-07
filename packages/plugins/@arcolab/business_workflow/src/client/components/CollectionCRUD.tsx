/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import React, { useMemo } from 'react';
import { useForm } from '@formily/react';
import {
  ExtendCollectionsProvider,
  RemoteSchemaComponent,
  SchemaComponent,
  SchemaComponentContext,
  useSchemaComponentContext,
  useActionContext,
  useDestroyActionProps,
  useFilterActionProps,
  useRefreshActionProps,
  useBulkDestroyActionProps,
} from '@nocobase/client';
import { createCrudSchema, CrudField, getCreateFormUid, getEditFormUid } from '../schemas/crudSchema';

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
}

export const CollectionCRUD: React.FC<CollectionCRUDProps> = ({ collectionName, collections, fields }) => {
  const schema = useMemo(() => createCrudSchema(collectionName, fields), [collectionName, fields]);

  const createFormUid = getCreateFormUid(collectionName);
  const editFormUid = getEditFormUid(collectionName);

  const CreateForm = useMemo(() => () => <RemoteSchemaComponent uid={createFormUid} noForm={true} />, [createFormUid]);

  const EditForm = useMemo(() => () => <RemoteSchemaComponent uid={editFormUid} noForm={true} />, [editFormUid]);

  return (
    <ExtendCollectionsProvider collections={collections}>
      <SchemaComponent
        schema={schema}
        scope={{
          useCancelActionProps,
          useDestroyActionProps,
          useBulkDestroyActionProps,
          useRefreshActionProps,
          useFilterActionProps,
        }}
        components={{
          CreateForm,
          EditForm,
          FilterAction,
        }}
      />
    </ExtendCollectionsProvider>
  );
};

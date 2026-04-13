/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import bwMasterDefinition from './bwMasterDefinition';
import bwMasterVersion from './bwMasterVersion';
import bwMasterState from './bwMasterState';
import bwMasterParallelGroup from './bwMasterParallelGroup';
import bwMasterNotificationRule from './bwMasterNotificationRule';
import bwMasterPreconditionRule from './bwMasterPreconditionRule';
import bwMasterSignatureRequirement from './bwMasterSignatureRequirement';
import bwRuntimeInstance from './bwRuntimeInstance';
import bwRuntimeTask from './bwRuntimeTask';
import bwRuntimeStateTransition from './bwRuntimeStateTransition';
import bwRuntimeException from './bwRuntimeException';
import bwRuntimeAudit from './bwRuntimeAudit';
import bwRuntimeDelegation from './bwRuntimeDelegation';
import bwSupportGroup from './bwSupportGroup';
import bwSupportRoleMapping from './bwSupportRoleMapping';
import bwSupportTimerJob from './bwSupportTimerJob';
import bwSupportGroupUser from './bwSupportGroupUser';
import bwMasterTransition from './bwMasterTransition';
import bwWorkflowUiConfig from './bwWorkflowUiConfig';

export const allCollections = [
  bwMasterDefinition,
  bwMasterVersion,
  bwMasterState,
  bwMasterParallelGroup,
  bwMasterNotificationRule,
  bwMasterPreconditionRule,
  bwMasterSignatureRequirement,
  bwRuntimeInstance,
  bwRuntimeTask,
  bwRuntimeStateTransition,
  bwRuntimeException,
  bwRuntimeAudit,
  bwRuntimeDelegation,
  bwSupportGroup,
  bwSupportRoleMapping,
  bwSupportTimerJob,
  bwSupportGroupUser,
  bwMasterTransition,
  bwWorkflowUiConfig,
];

export {
  bwMasterDefinition,
  bwMasterVersion,
  bwMasterState,
  bwMasterParallelGroup,
  bwMasterNotificationRule,
  bwMasterPreconditionRule,
  bwMasterSignatureRequirement,
  bwRuntimeInstance,
  bwRuntimeTask,
  bwRuntimeStateTransition,
  bwRuntimeException,
  bwRuntimeAudit,
  bwRuntimeDelegation,
  bwSupportGroup,
  bwSupportRoleMapping,
  bwSupportTimerJob,
  bwSupportGroupUser,
  bwMasterTransition,
  bwWorkflowUiConfig,
};

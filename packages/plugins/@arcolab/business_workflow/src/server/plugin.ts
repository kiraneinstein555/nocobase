/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Plugin } from '@nocobase/server';
import { uid } from '@nocobase/utils';
import { UiSchemaRepository } from '@nocobase/plugin-ui-schema-storage';
import { getAllFormSchemas } from './form-schemas';
import { SupportService } from './support-service';
import { TransitionEngine } from './transition-engine';

const ALL_COLLECTIONS = [
  'bw_master_definition',
  'bw_master_version',
  'bw_master_state',
  'bw_master_parallel_group',
  'bw_master_notification_rule',
  'bw_master_precondition_rule',
  'bw_master_signature_requirement',
  'bw_runtime_instance',
  'bw_runtime_task',
  'bw_runtime_state_transition',
  'bw_runtime_exception',
  'bw_runtime_audit',
  'bw_runtime_delegation',
  'bw_support_group',
  'bw_support_role_mapping',
  'bw_support_timer_job',
  'bw_support_group_user',
  'bw_master_transition',
  'bw_workflow_ui_config',
  'bw_collection_workflow_link',
];

export class BusinessWorkflowServer extends Plugin {
  supportService!: SupportService;
  transitionEngine!: TransitionEngine;
  private _hookedCollections = new Set<string>();
  private _processingRecords = new Set<string>();
  private _syncingInstances = new Set<string>(); // guard against afterSave recursion on bw_runtime_instance
  private _instanceCreatedRecords = new Set<string>(); // records created by instance afterSave (suppress afterCreate loop)

  async beforeLoad() {
    // Collections are auto-loaded from the collections/ directory
    this.db.addMigrations({
      namespace: this.name,
      directory: __dirname + '/migrations',
    });
  }

  async load() {
    this.supportService = new SupportService(this.db);
    this.transitionEngine = new TransitionEngine(this.db, this.app.logger);

    const actions: string[] = [];
    for (const collection of ALL_COLLECTIONS) {
      actions.push(`${collection}:*`);
    }

    this.app.acl.registerSnippet({
      name: `pm.${this.name}`,
      actions,
    });

    // Ensure all plugin tables exist in the database
    for (const name of ALL_COLLECTIONS) {
      const collection = this.db.getCollection(name);
      if (collection) {
        await collection.sync({ alter: { drop: false } });
      }
    }

    // Scan existing admin forms for bw_runtime_instance and inject Workflow Panel
    await this.scanAndInjectWorkflowPanels();

    await this.validateWorkflowConfig();

    // ── Dynamic collection picker API ─────────────────────────────────────
    // Returns the list of user-created business collections for the
    // collection_name dropdown in bw_runtime_instance (Dry-Run attachment).
    // Query the `collections` repository (DB table) directly — this table only holds
    // user-created collections and has reliable name/title columns.
    // Plugin-registered collections (bw_*, etc.) are loaded from files and NOT stored
    // in this table, so complex exclusion lists are unnecessary.
    const SYSTEM_EXCLUDED_NAMES = new Set(['users', 'roles']);

    const bwWorkflowActions = {
      // GET /api/bw_workflow:configHealth
      // Always returns structured status (never throws).
      configHealth: async (ctx: any, next: any) => {
        const health = await this.getWorkflowConfigHealth();
        ctx.body = health;
        await next();
      },
      listCollections: async (ctx: any, next: any) => {
        const repo = ctx.db.getRepository('collections');
        if (!repo) {
          ctx.body = [];
          return next();
        }

        const records = await repo.find({ paginate: false });
        const options = records
          .filter((r: any) => !SYSTEM_EXCLUDED_NAMES.has(r.get('name')))
          .map((r: any) => ({
            label: r.get('title') || r.get('name'),
            value: r.get('name'),
          }))
          .sort((a: any, b: any) => a.label.localeCompare(b.label));

        // Return plain array — avoids any response-wrapper ambiguity on the client
        ctx.body = options;
        await next();
      },

      // ── Return field definitions for a business collection ──────────────
      // GET /api/bw_workflow:getCollectionFields?collectionName=log_book_01
      getCollectionFields: async (ctx: any, next: any) => {
        const collectionName = ctx.action?.params?.collectionName;
        if (!collectionName) {
          ctx.body = { fields: [] };
          return next();
        }

        const collection = ctx.db.getCollection(collectionName);
        if (!collection) {
          ctx.body = { fields: [] };
          return next();
        }

        const fields: any[] = [];
        const allFields = collection.getFields();
        for (const field of allFields) {
          const opts = field.options || {};
          // Skip internal NocoBase fields
          if (['createdAt', 'updatedAt', 'createdById', 'updatedById'].includes(opts.name)) continue;
          fields.push({
            name: opts.name,
            type: opts.type,
            interface: opts.interface,
            title: opts.uiSchema?.title || opts.name,
            uiSchema: opts.uiSchema,
            target: opts.target,
            foreignKey: opts.foreignKey,
            targetKey: opts.targetKey,
          });
        }

        ctx.body = { collectionName, fields };
        await next();
      },

      // GET /api/bw_workflow:listTargetOptions?target=bw_master_definition&labelField=name
      // Returns { options: [{ value: id, label: name }, ...] } for belongsTo dropdowns
      listTargetOptions: async (ctx: any, next: any) => {
        const { target, labelField } = ctx.action?.params || {};
        if (!target) {
          ctx.body = { options: [] };
          return next();
        }

        const repo = ctx.db.getRepository(target);
        if (!repo) {
          ctx.body = { options: [] };
          return next();
        }

        const records = await repo.find({ paginate: false });
        const label = labelField || 'name';
        const targetCol = ctx.db.getCollection(target);
        const pkAttr = targetCol?.model?.primaryKeyAttribute || 'id';

        const options = records.map((r: any) => {
          const raw = typeof r.toJSON === 'function' ? r.toJSON() : r;
          return {
            value: raw[pkAttr],
            label: raw[label] || raw.name || raw.title || raw.nickname || String(raw[pkAttr]),
          };
        });

        ctx.body = { options };
        await next();
      },

      // ── Fetch the linked business record for an instance ────────────────
      // GET /api/bw_workflow:getLinkedRecord?instanceId=<uuid>
      getLinkedRecord: async (ctx: any, next: any) => {
        const instanceId = ctx.action?.params?.instanceId;
        if (!instanceId) {
          ctx.throw(400, 'instanceId is required');
        }

        const instanceRepo = ctx.db.getRepository('bw_runtime_instance');
        const instance = await instanceRepo.findOne({
          filter: { id: instanceId },
          appends: ['definition', 'version', 'currentState', 'startedByUser', 'assignedGroup', 'assignedTo'],
        });
        if (!instance) {
          ctx.throw(404, 'Instance not found');
        }

        const collectionName = instance.get('collection_name');
        const recordId = instance.get('record_id');
        let linkedRecord = null;

        if (collectionName && recordId) {
          const repo = ctx.db.getRepository(collectionName);
          if (repo) {
            linkedRecord = await repo.findOne({ filterByTk: recordId });
            if (linkedRecord && typeof linkedRecord.toJSON === 'function') {
              linkedRecord = linkedRecord.toJSON();
            }
          }
        }

        ctx.body = {
          instance: typeof instance.toJSON === 'function' ? instance.toJSON() : instance,
          linkedRecord,
          collectionName,
        };
        await next();
      },

      // ── Update the linked business record (two-way binding) ─────────────
      // POST /api/bw_workflow:updateLinkedRecord
      // Body: { instanceId, values: { field1: val1, ... } }
      updateLinkedRecord: async (ctx: any, next: any) => {
        const { instanceId, values } = ctx.action?.params?.values || ctx.request?.body || {};
        if (!instanceId || !values) {
          ctx.throw(400, 'instanceId and values are required');
        }

        const instanceRepo = ctx.db.getRepository('bw_runtime_instance');
        const instance = await instanceRepo.findOne({ filter: { id: instanceId } });
        if (!instance) {
          ctx.throw(404, 'Instance not found');
        }

        const collectionName = instance.get('collection_name') as string;
        const recordId = instance.get('record_id') as string;
        if (!collectionName || !recordId) {
          ctx.throw(400, 'Instance has no linked collection');
        }

        const repo = ctx.db.getRepository(collectionName);
        if (!repo) {
          ctx.throw(404, `Collection ${collectionName} not found`);
        }

        // Update the business record
        await repo.update({ filterByTk: recordId, values });

        // Write audit trail
        const auditRepo = ctx.db.getRepository('bw_runtime_audit');
        if (auditRepo) {
          const userId = ctx.state?.currentUser?.id;
          await auditRepo
            .create({
              values: {
                instance_id: instanceId,
                event_type: 'record_updated',
                timestamp: new Date(),
                user_id: userId || null,
                details: { collection: collectionName, recordId, changedFields: Object.keys(values) },
              },
            })
            .catch((e: any) => this.app.logger.debug(`[bw] audit write failed: ${e.message}`));
        }

        // Fetch updated record to return
        let updated = await repo.findOne({ filterByTk: recordId });
        if (updated && typeof updated.toJSON === 'function') {
          updated = updated.toJSON();
        }

        ctx.body = { success: true, record: updated };
        await next();
      },

      // ── Workflow flow data for visualization ────────────────────────────
      // GET /api/bw_workflow:getFlowData?instanceId=<uuid>
      // Now includes master transitions as the base graph, overlaid with runtime transition status.
      getFlowData: async (ctx: any, next: any) => {
        const instanceId = ctx.action?.params?.instanceId;
        if (!instanceId) {
          ctx.throw(400, 'instanceId is required');
        }

        const instanceRepo = ctx.db.getRepository('bw_runtime_instance');
        const instance = await instanceRepo.findOne({
          filter: { id: instanceId },
          appends: ['definition', 'version', 'currentState', 'assignedGroup', 'assignedTo'],
        });
        if (!instance) {
          ctx.throw(404, 'Instance not found');
        }

        const versionId = instance.get('version_id');
        const currentStateId = instance.get('current_state_id');

        // Fetch all states for this version (ordered by sequence)
        const stateRepo = ctx.db.getRepository('bw_master_state');
        const states = await stateRepo.find({
          filter: { version_id: versionId },
          sort: ['sequence'],
        });

        // Fetch design-time master transitions for the full graph structure
        const masterTransRepo = ctx.db.getRepository('bw_master_transition');
        let masterTransitions: any[] = [];
        if (masterTransRepo) {
          masterTransitions = await masterTransRepo.find({
            filter: { version_id: versionId },
            appends: ['fromState', 'toState'],
          });
        }

        // Fetch runtime transitions for this instance
        const transitionRepo = ctx.db.getRepository('bw_runtime_state_transition');
        const transitions = await transitionRepo.find({
          filter: { instance_id: instanceId },
          sort: ['createdAt'],
          appends: ['fromState', 'toState', 'user'],
        });

        // Determine completed state IDs from runtime transitions
        const completedStateIds = new Set<string>();
        for (const t of transitions) {
          const fromId = t.get('from_state_id');
          if (fromId) completedStateIds.add(String(fromId));
        }

        const stateNodes = states.map((s: any) => {
          const raw = typeof s.toJSON === 'function' ? s.toJSON() : s;
          const stateId = String(raw.id);
          let status: 'completed' | 'current' | 'pending' = 'pending';
          if (stateId === String(currentStateId)) status = 'current';
          else if (completedStateIds.has(stateId)) status = 'completed';
          return { ...raw, status };
        });

        const transitionEdges = transitions.map((t: any) => (typeof t.toJSON === 'function' ? t.toJSON() : t));

        // Master transition edges (design-time graph structure)
        const masterEdges = masterTransitions.map((t: any) => (typeof t.toJSON === 'function' ? t.toJSON() : t));

        ctx.body = {
          instance: typeof instance.toJSON === 'function' ? instance.toJSON() : instance,
          states: stateNodes,
          transitions: transitionEdges,
          masterTransitions: masterEdges,
          currentStateId,
        };
        await next();
      },

      // ── UI Config: get field config for a version + collection ──────────
      // GET /api/bw_workflow:getUiConfig?versionId=<uuid>&collectionName=<name>
      getUiConfig: async (ctx: any, next: any) => {
        const { versionId, collectionName } = ctx.action?.params || {};
        if (!versionId || !collectionName) {
          ctx.throw(400, 'versionId and collectionName are required');
        }

        const repo = ctx.db.getRepository('bw_workflow_ui_config');
        if (!repo) {
          ctx.body = { configs: [] };
          return next();
        }

        const configs = await repo.find({
          filter: { version_id: versionId, collection_name: collectionName },
          sort: ['sort_order'],
        });

        ctx.body = {
          configs: configs.map((c: any) => (typeof c.toJSON === 'function' ? c.toJSON() : c)),
        };
        await next();
      },

      // ── UI Config: save (batch upsert) field config for a version ──────
      // POST /api/bw_workflow:saveUiConfig
      // Body: { versionId, collectionName, fields: [{ field_name, visible, sort_order, read_only, custom_label }] }
      saveUiConfig: async (ctx: any, next: any) => {
        const { versionId, collectionName, fields } = ctx.action?.params?.values || ctx.request?.body || {};
        if (!versionId || !collectionName || !Array.isArray(fields)) {
          ctx.throw(400, 'versionId, collectionName and fields[] are required');
        }

        const repo = ctx.db.getRepository('bw_workflow_ui_config');
        if (!repo) {
          ctx.throw(500, 'bw_workflow_ui_config collection not available');
        }

        // Remove existing configs for this version+collection, then re-insert
        await repo.destroy({
          filter: { version_id: versionId, collection_name: collectionName },
        });

        const created: any[] = [];
        for (const f of fields) {
          const record = await repo.create({
            values: {
              version_id: versionId,
              collection_name: collectionName,
              field_name: f.field_name,
              visible: f.visible ?? true,
              sort_order: f.sort_order ?? 0,
              read_only: f.read_only ?? false,
              custom_label: f.custom_label || null,
            },
          });
          created.push(typeof record.toJSON === 'function' ? record.toJSON() : record);
        }

        // Audit trail
        const auditRepo = ctx.db.getRepository('bw_runtime_audit');
        if (auditRepo) {
          const userId = ctx.state?.currentUser?.id;
          await auditRepo
            .create({
              values: {
                event_type: 'ui_config_updated',
                timestamp: new Date(),
                user_id: userId || null,
                details: { versionId, collectionName, fieldCount: fields.length },
              },
            })
            .catch(() => {});
        }

        ctx.body = { success: true, configs: created };
        await next();
      },

      // ── Master Transitions: design-time edges for a version ─────────────
      // GET /api/bw_workflow:getMasterTransitions?versionId=<uuid>
      getMasterTransitions: async (ctx: any, next: any) => {
        const versionId = ctx.action?.params?.versionId;
        if (!versionId) {
          ctx.throw(400, 'versionId is required');
        }

        const repo = ctx.db.getRepository('bw_master_transition');
        if (!repo) {
          ctx.body = { transitions: [] };
          return next();
        }

        const transitions = await repo.find({
          filter: { version_id: versionId },
          appends: ['fromState', 'toState'],
        });

        ctx.body = {
          transitions: transitions.map((t: any) => (typeof t.toJSON === 'function' ? t.toJSON() : t)),
        };
        await next();
      },

      // ── Repair/Sync all linked records ──────────────────────────────────
      // POST /api/bw_workflow:repairSync
      // Scans all runtime instances and re-syncs bw_* fields to business records.
      // Also reverse-syncs: finds business records with bw_workflow_instance_id
      // and updates the runtime instance if needed.
      repairSync: async (ctx: any, next: any) => {
        const instanceRepo = ctx.db.getRepository('bw_runtime_instance');
        const results: any[] = [];

        // Phase 1: For each instance with valid collection_name + record_id,
        // re-run writeBack
        const allInstances = await instanceRepo.find({ paginate: false });
        for (const inst of allInstances) {
          const collectionName = inst.get('collection_name') as string;
          const recordId = inst.get('record_id') as string;
          const instanceId = inst.get('id') as string;

          if (!collectionName || !recordId) {
            results.push({ instanceId, status: 'skipped', reason: 'no collection_name or record_id' });
            continue;
          }

          // Validate the record actually exists
          const targetRepo = ctx.db.getRepository(collectionName);
          if (!targetRepo) {
            results.push({
              instanceId,
              collectionName,
              status: 'skipped',
              reason: `collection ${collectionName} not found`,
            });
            continue;
          }

          const targetRecord = await targetRepo.findOne({ filterByTk: recordId }).catch(() => null);
          if (!targetRecord) {
            results.push({ instanceId, collectionName, recordId, status: 'skipped', reason: 'record not found' });
            continue;
          }

          // Re-run writeBack
          try {
            await (this as any).writeBackWorkflowFields(collectionName, recordId, inst);
            results.push({ instanceId, collectionName, recordId, status: 'synced' });
          } catch (e: any) {
            results.push({ instanceId, collectionName, recordId, status: 'error', reason: e.message });
          }
        }

        // Phase 2: Find orphaned business records (bw_workflow_instance_id set
        // but the referenced instance doesn't exist) — scan known collections
        const collectionsRepo = ctx.db.getRepository('collections');
        if (collectionsRepo) {
          const userCollections = await collectionsRepo.find({ paginate: false });
          for (const col of userCollections) {
            const cn = col.get('name') as string;
            if (!cn || cn.startsWith('bw_')) continue;
            const collection = ctx.db.getCollection(cn);
            if (!collection || !collection.getField('bw_workflow_instance_id')) continue;

            const bizRepo = ctx.db.getRepository(cn);
            if (!bizRepo) continue;

            // Find records with a bw_workflow_instance_id
            const orphanRecords = await bizRepo
              .find({
                filter: { bw_workflow_instance_id: { $ne: null } },
                paginate: false,
              })
              .catch(() => []);

            for (const rec of orphanRecords) {
              const bwInstanceId = rec.get('bw_workflow_instance_id') as string;
              if (!bwInstanceId) continue;

              // Check if this instance exists
              const linkedInstance = await instanceRepo.findOne({ filter: { id: bwInstanceId } }).catch(() => null);
              if (linkedInstance) {
                // Instance exists — push writeBack again
                const rid = rec.get('id');
                try {
                  await (this as any).writeBackWorkflowFields(cn, String(rid), linkedInstance);
                  results.push({
                    collectionName: cn,
                    recordId: String(rid),
                    instanceId: bwInstanceId,
                    status: 'reverse-synced',
                  });
                } catch (e: any) {
                  results.push({
                    collectionName: cn,
                    recordId: String(rid),
                    instanceId: bwInstanceId,
                    status: 'reverse-error',
                    reason: e.message,
                  });
                }
              } else {
                results.push({
                  collectionName: cn,
                  recordId: String(rec.get('id')),
                  instanceId: bwInstanceId,
                  status: 'orphaned',
                  reason: 'instance does not exist',
                });
              }
            }
          }
        }

        ctx.body = { success: true, results };
        await next();
      },

      // ── Execute a state transition ──────────────────────────────────────
      // POST /api/bw_workflow:executeTransition
      // Body: { instanceId, toStateId, comment?, triggerType? }
      executeTransition: async (ctx: any, next: any) => {
        const body = ctx.action?.params?.values || ctx.request?.body || {};
        const { instanceId, toStateId, comment, triggerType } = body;

        if (!instanceId || !toStateId) {
          ctx.throw(400, 'instanceId and toStateId are required');
        }

        const userId = ctx.state?.currentUser?.id;
        if (!userId) {
          ctx.throw(401, 'Unauthorized: Missing user context');
        }

        const result = await this.transitionEngine.processTransition({
          instanceId,
          toStateId,
          userId,
          comment,
          triggerType: triggerType || 'user',
        });

        if (!result.success) {
          ctx.throw(400, result.error);
        }

        // Trigger writeBack to business record
        if (result.instance) {
          const collectionName = result.instance.collection_name;
          const recordId = result.instance.record_id;
          if (collectionName && recordId) {
            try {
              // Re-fetch as Sequelize model (writeBack uses .get())
              const freshInst = await ctx.db
                .getRepository('bw_runtime_instance')
                .findOne({ filter: { id: instanceId } });
              if (freshInst) {
                await (this as any).writeBackWorkflowFields(collectionName, String(recordId), freshInst);
              }
            } catch (e: any) {
              this.app.logger.warn(`[bw] executeTransition writeBack failed: ${e.message}`);
            }
          }
        }

        ctx.body = result;
        await next();
      },

      // ── Get available transitions for an instance ───────────────────────
      // GET /api/bw_workflow:getAvailableTransitions?instanceId=<uuid>
      getAvailableTransitions: async (ctx: any, next: any) => {
        const instanceId = ctx.action?.params?.instanceId;
        if (!instanceId) {
          ctx.throw(400, 'instanceId is required');
        }
        const userId = ctx.state?.currentUser?.id;
        const transitions = await this.transitionEngine.getAvailableTransitions(instanceId);
        const allowedTransitions = userId
          ? await this.transitionEngine.getAllowedTransitionsForUser(instanceId, userId)
          : [];
        const allowedActions = allowedTransitions.map((t: any) => ({
          id: t.transitionId,
          name: t.name,
        }));
        ctx.body = { transitions, allowedActions };
        await next();
      },

      // ── Toggle instance lock (Kill Switch) ─────────────────────────────
      // POST /api/bw_workflow:toggleLock
      // Body: { instanceId, locked: true|false }
      toggleLock: async (ctx: any, next: any) => {
        const body = ctx.action?.params?.values || ctx.request?.body || {};
        const { instanceId, locked } = body;

        if (!instanceId || locked === undefined) {
          ctx.throw(400, 'instanceId and locked are required');
        }

        const userId = ctx.state?.currentUser?.id;
        const result = await this.transitionEngine.toggleLock(instanceId, !!locked, userId);

        if (!result.success) {
          ctx.throw(400, result.error);
        }

        ctx.body = result;
        await next();
      },

      // ── Link Workflow to Collection ─────────────────────────────────────
      // POST /api/bw_workflow:linkWorkflow
      // Body: { collectionName, definitionId }
      // Called when a user adds a "Business Workflow" field to a collection.
      // Injects all bw_* fields and registers auto-sync hooks.
      linkWorkflow: async (ctx: any, next: any) => {
        const body = ctx.action?.params?.values || ctx.request?.body || {};
        const { collectionName, definitionId } = body;

        if (!collectionName) {
          ctx.throw(400, 'collectionName is required');
        }
        if (!definitionId) {
          ctx.throw(400, 'definitionId is required');
        }

        // Verify the definition exists
        const defRepo = ctx.db.getRepository('bw_master_definition');
        if (defRepo) {
          const def = await defRepo.findOne({ filter: { id: definitionId } });
          if (!def) {
            ctx.throw(404, `Workflow definition ${definitionId} not found`);
          }
        }

        // Find the active version for this definition
        const versionRepo = ctx.db.getRepository('bw_master_version');
        let versionId: string | undefined;
        if (versionRepo) {
          const activeVersion = await versionRepo.findOne({
            filter: { definition_id: definitionId, is_active: true },
          });
          if (activeVersion) {
            versionId = String(activeVersion.get('id'));
          }
        }

        // ── Persist the collection → definition link (definition-based binding) ──
        // This is the single source of truth. It survives server restarts and
        // does not depend on runtime instance data.
        const linkRepo = ctx.db.getRepository('bw_collection_workflow_link');
        if (linkRepo) {
          const existing = await linkRepo.findOne({ filter: { collection_name: collectionName } }).catch(() => null);
          if (existing) {
            await linkRepo.update({
              filter: { collection_name: collectionName },
              values: { definition_id: definitionId, active_version_id: versionId || null },
            });
          } else {
            await linkRepo.create({
              values: {
                id: uid(),
                collection_name: collectionName,
                definition_id: definitionId,
                active_version_id: versionId || null,
              },
            });
          }
        }

        // Inject all bw_* fields into the target collection
        await this.injectWorkflowField(collectionName);

        // Register auto-sync hooks for the collection
        this.registerAutoSyncHookForCollection(collectionName, {
          definitionId,
          versionId: versionId || '',
        });

        this.app.logger.info(
          `[bw] linkWorkflow: linked ${collectionName} → definition ${definitionId} (version=${
            versionId || 'none'
          }) — persisted to bw_collection_workflow_link`,
        );

        ctx.body = { success: true, collectionName, definitionId, versionId };
        await next();
      },
    };

    // Register bw_workflow as a custom resource.
    // NocoBase routes it as /api/bw_workflow:actionName.
    this.app.resourceManager.define({
      name: 'bw_workflow',
      actions: bwWorkflowActions,
    });

    // All logged-in users can access these workflow APIs (authorization enforced inside engine).
    this.app.acl.allow('bw_workflow', '*', 'loggedIn');

    // ── Auto-inject WorkflowPanelBlockModel into admin drawers ──────────────
    // The FlowModel persistence pipeline bypasses Sequelize hooks (hooks:false,
    // disableInsertHook:true). The only reliable hook point is a resourcer
    // middleware that runs AFTER the flowModels:save / flowModels:insertAdjacent
    // action has committed the new model tree to the DB.
    this.app.resourceManager.use(
      async (ctx: any, next: any) => {
        if (ctx?.action?.resourceName !== 'flowModels') return next();
        const actionName = ctx?.action?.actionName;
        if (actionName !== 'save' && actionName !== 'insertAdjacent') return next();

        // Let the save/insert complete first
        await next();

        try {
          // Collect all nodes from the request payload tree, tracking parent UIDs.
          // In the subModels tree, child nodes don't carry an explicit parentId —
          // their parent is the node whose subModels object contains them.
          const values = ctx?.action?.params?.values ?? ctx?.action?.params?.options;
          if (!values || typeof values !== 'object') return;

          const hits: Array<{ use: string; parentUid: string; uid: string }> = [];
          const walk = (node: any, parentUid: string | null) => {
            if (!node || typeof node !== 'object') return;
            const use = node.use;
            if ((use === 'CreateFormModel' || use === 'EditFormModel') && parentUid) {
              const collectionName = node.stepParams?.resourceSettings?.init?.collectionName;
              if (collectionName === 'bw_runtime_instance') {
                hits.push({ use, parentUid, uid: node.uid });
              }
            }
            const subModels = node?.subModels;
            if (subModels && typeof subModels === 'object') {
              for (const val of Object.values(subModels)) {
                const items = Array.isArray(val) ? val : [val];
                for (const child of items) walk(child, node.uid);
              }
            }
          };
          walk(values, values.parentId || null);

          for (const hit of hits) {
            await this.injectWorkflowPanelBlock(hit.parentUid, hit.uid);
          }
        } catch (err: any) {
          this.app.logger.warn(`[bw] flowModels middleware auto-inject failed: ${err.message}`);
        }
      },
      { tag: 'bw-auto-inject-workflow-panel' },
    );

    // ── Enrich bw_runtime_instance list/get with the linked business record ──
    // Since collection_name + record_id form a polymorphic reference (can point to
    // any user-created collection), we resolve it server-side and attach the full
    // business record as `linkedRecord` on each instance.  This makes all fields
    // of the linked record (e.g. orders fields) available in the UI without
    // requiring a static Sequelize association.
    this.app.resourcer.use(
      async (ctx: any, next: any) => {
        await next();

        if (ctx.action?.resourceName !== 'bw_runtime_instance') return;
        if (!['list', 'get'].includes(ctx.action?.actionName)) return;

        const body = ctx.body;
        if (!body) return;

        // Normalise: list → body.data (array), get → plain object
        let records: any[];
        if (body?.data && Array.isArray(body.data)) {
          records = body.data;
        } else if (Array.isArray(body)) {
          records = body;
        } else if (body?.rows && Array.isArray(body.rows)) {
          records = body.rows;
        } else if (body && body.collection_name) {
          records = [body];
        } else {
          return;
        }

        if (!records.length) return;

        // Group instances by collection_name for batch fetching
        const groups: Record<string, any[]> = {};
        for (const rec of records) {
          const cn = rec?.collection_name;
          const rid = rec?.record_id;
          if (cn && rid) {
            (groups[cn] = groups[cn] || []).push(rec);
          }
        }

        for (const [collectionName, instances] of Object.entries(groups)) {
          try {
            const repo = ctx.db.getRepository(collectionName);
            if (!repo) continue;

            const ids = instances.map((i: any) => i.record_id);
            const linked = await repo.find({ filter: { id: ids }, paginate: false });

            const byId: Record<string, any> = {};
            for (const lr of linked) {
              const raw = typeof lr.toJSON === 'function' ? lr.toJSON() : lr;
              byId[String(raw.id ?? lr.get?.('id'))] = raw;
            }

            for (const inst of instances) {
              inst.linkedRecord = byId[String(inst.record_id)] ?? null;
              inst.linkedCollectionName = collectionName;
            }
          } catch (e: any) {
            this.app.logger.debug(`[bw] linkedRecord fetch skipped for "${collectionName}": ${e.message}`);
          }
        }
      },
      { tag: 'bw-instance-linked-record' },
    );

    // ── Auto-trigger linkWorkflow when a "businessWorkflow" field is added ──
    // When a user adds a Business Workflow field via Collection Manager UI,
    // we intercept the field creation and trigger bw_* field injection + hook registration.
    this.db.on('fields.afterCreate', async (fieldModel: any) => {
      try {
        const iface = fieldModel.get('interface');
        if (iface !== 'businessWorkflow') return;

        const collectionName = fieldModel.get('collectionName');
        const options = fieldModel.get('options') || {};
        const definitionId = options.bwDefinitionId;

        if (!collectionName) return;

        this.app.logger.info(
          `[bw] fields.afterCreate: detected businessWorkflow field on ${collectionName}, definitionId=${
            definitionId || 'none'
          }`,
        );

        // Inject all bw_* fields into the target collection
        await this.injectWorkflowField(collectionName);

        // Find the active version for the selected definition
        let versionId: string | undefined;
        if (definitionId) {
          const versionRepo = this.db.getRepository('bw_master_version');
          if (versionRepo) {
            const activeVersion = await versionRepo.findOne({
              filter: { definition_id: definitionId, is_active: true },
            });
            if (activeVersion) {
              versionId = String(activeVersion.get('id'));
            }
          }
        }

        // ── Persist the collection → definition link ──────────────────────
        if (definitionId) {
          const linkRepo = this.db.getRepository('bw_collection_workflow_link');
          if (linkRepo) {
            const existing = await linkRepo.findOne({ filter: { collection_name: collectionName } }).catch(() => null);
            if (existing) {
              await linkRepo.update({
                filter: { collection_name: collectionName },
                values: { definition_id: definitionId, active_version_id: versionId || null },
              });
            } else {
              await linkRepo.create({
                values: {
                  id: uid(),
                  collection_name: collectionName,
                  definition_id: definitionId,
                  active_version_id: versionId || null,
                },
              });
            }
          }
        }

        // Register auto-sync hooks for the collection
        this.registerAutoSyncHookForCollection(collectionName, {
          definitionId: definitionId || '',
          versionId: versionId || '',
        });

        this.app.logger.info(
          `[bw] fields.afterCreate: linked ${collectionName} to workflow definition=${
            definitionId || 'none'
          }, version=${versionId || 'none'}`,
        );
      } catch (err: any) {
        this.app.logger.error(`[bw] fields.afterCreate businessWorkflow hook error: ${err.message}`);
      }
    });

    // ── Inject fields + write back whenever an instance is created or updated ──
    // This is the primary trigger for field injection into business collections.
    // When a user creates/edits an instance and sets collection_name + record_id,
    // we inject all bw_* fields into that collection and write back the values.
    //
    // IMPORTANT: We defer the writeBack to after the transaction commits using
    // setImmediate, because the afterSave hook runs inside the INSERT/UPDATE
    // transaction. Updating the business record from inside that transaction
    // would deadlock.
    this.db.on('bw_runtime_instance.afterSave', async (instance: any) => {
      const instanceId = String(instance.get('id') || '');
      if (this._syncingInstances.has(instanceId)) return;

      // Capture everything we need synchronously
      const collectionName: string | undefined = instance.get('collection_name');
      if (!collectionName) return;

      const capturedRecordId = instance.get('record_id') as string | undefined;
      const capturedDefId = instance.get('definition_id');
      const capturedVerId = instance.get('version_id');

      // injectRuntimeFields is read-heavy + idempotent, safe inside the hook
      await this.injectRuntimeFields(collectionName);

      // Register hooks for this collection (idempotent)
      this.registerAutoSyncHookForCollection(collectionName, {
        definitionId: capturedDefId,
        versionId: capturedVerId,
      });

      // Defer all repository mutations to after the transaction commits
      setImmediate(async () => {
        if (this._syncingInstances.has(instanceId)) return;
        this._syncingInstances.add(instanceId);

        let autoCreatedRecordId: string | null = null; // track for guard cleanup

        try {
          const targetRepo = this.db.getRepository(collectionName);
          if (!targetRepo) return;

          const instanceRepo = this.db.getRepository('bw_runtime_instance');
          if (!instanceRepo) return;

          // Re-fetch the instance to get the LATEST record_id.
          // Another path (collection.afterCreate orphan linking) may have
          // already set record_id between sync capture and this deferred block.
          const currentInstance = await instanceRepo.findOne({ filter: { id: instanceId } });
          if (!currentInstance) return;

          let recordId: string | number | undefined = (currentInstance.get('record_id') as string) || capturedRecordId;

          this.app.logger.info(
            `[bw] afterSave deferred: instance=${instanceId}, collection=${collectionName}, record_id=${
              recordId || 'NULL'
            }`,
          );

          if (!recordId || recordId === '' || recordId === 'ID') {
            // ── record_id is EMPTY — auto-create a business record ──────
            try {
              // Mark the upcoming record so the collection's afterCreate hook
              // does NOT try to create a second instance (this IS the instance path).
              const pendingKey = `${collectionName}:pending:${instanceId}`;
              this._instanceCreatedRecords.add(pendingKey);

              const newRecord = await targetRepo.create({ values: {} });
              const newId = String(newRecord.get('id'));

              // Transfer the guard from pending → real record id
              this._instanceCreatedRecords.delete(pendingKey);
              this._instanceCreatedRecords.add(`${collectionName}:${newId}`);
              autoCreatedRecordId = newId;

              recordId = newId;
              this.app.logger.info(
                `[bw] afterSave deferred: auto-created record ${collectionName}#${newId} for instance ${instanceId}`,
              );
            } catch (createErr: any) {
              this.app.logger.error(
                `[bw] afterSave deferred: failed to auto-create record in ${collectionName}: ${createErr.message}`,
              );
              return;
            }
          }

          // ── Ensure instance defaults are always populated ─────────────
          const defaults: Record<string, any> = {};
          if (autoCreatedRecordId) defaults.record_id = autoCreatedRecordId;
          if (!currentInstance.get('started_at')) defaults.started_at = new Date();
          if (!currentInstance.get('status')) defaults.status = 'in_progress';
          if (!currentInstance.get('mode')) defaults.mode = 'enforced';
          if (Object.keys(defaults).length > 0) {
            await instanceRepo.update({ filter: { id: instanceId }, values: defaults });
          }

          // ── ALWAYS writeBack ──────────────────────────────────────────
          // Re-fetch freshest instance data (after defaults + record_id update)
          const freshInstance = await instanceRepo.findOne({ filter: { id: instanceId } });

          if (freshInstance && recordId) {
            const guardKey = `${collectionName}:${recordId}`;
            this._processingRecords.add(guardKey);
            try {
              await this.writeBackWorkflowFields(collectionName, String(recordId), freshInstance);
              this.app.logger.info(
                `[bw] afterSave deferred: writeBack completed for ${collectionName}#${recordId} ← instance ${instanceId}`,
              );
            } finally {
              this._processingRecords.delete(guardKey);
            }
          } else {
            this.app.logger.warn(
              `[bw] afterSave deferred: skipping writeBack — freshInstance=${!!freshInstance}, recordId=${
                recordId || 'NULL'
              } for instance ${instanceId}`,
            );
          }
        } catch (err: any) {
          this.app.logger.error(`[bw] afterSave deferred failed for instance ${instanceId}: ${err.message}`);
        } finally {
          this._syncingInstances.delete(instanceId);
          // Clean up instance-created-record guards
          if (autoCreatedRecordId) {
            this._instanceCreatedRecords.delete(`${collectionName}:${autoCreatedRecordId}`);
          }
          if (capturedRecordId) {
            this._instanceCreatedRecords.delete(`${collectionName}:${capturedRecordId}`);
          }
        }
      });
    });

    // ── Clean up ghost FK refs when an instance is deleted ─────────────────
    // Without this, the business record keeps a bw_workflow_instance_id that
    // points to a deleted instance, and all bw_* fields become stale.
    this.db.on('bw_runtime_instance.afterDestroy', async (instance: any) => {
      const collectionName = instance.get('collection_name') as string | undefined;
      const recordId = instance.get('record_id') as string | undefined;
      const instanceId = String(instance.get('id') || '');
      if (!collectionName || !recordId) return;

      setImmediate(async () => {
        try {
          const repo = this.db.getRepository(collectionName);
          if (!repo) return;

          const record = await repo.findOne({ filterByTk: recordId }).catch(() => null);
          if (!record) return;

          // Only clear if the record still references this specific instance
          const linkedId = record.get('bw_workflow_instance_id');
          if (linkedId && String(linkedId) === instanceId) {
            await repo.update({
              filterByTk: recordId,
              values: {
                bw_workflow_instance_id: null,
                bw_status: null,
                bw_mode: null,
                bw_definition_name: null,
                bw_definition_code: null,
                bw_definition_description: null,
                bw_definition_status: null,
                bw_version_code: null,
                bw_current_state_name: null,
                bw_started_by_name: null,
              },
            });
            this.app.logger.info(
              `[bw] afterDestroy: cleared bw_* fields on ${collectionName}#${recordId} (instance ${instanceId} deleted)`,
            );
          }
        } catch (err: any) {
          this.app.logger.warn(`[bw] afterDestroy cleanup failed for instance ${instanceId}: ${err.message}`);
        }
      });
    });

    // ── FLOW A: Collection Record → auto-create/sync Runtime Instance ─────
    // When a record is created in a business collection that already has bw_*
    // fields injected, and the record has no instance yet, auto-create one
    // using the collection's active workflow version.
    // This uses a dynamic afterCreate listener registered per collection on startup.
    this.app.on('afterStart', async () => {
      await this.registerCollectionAutoSyncHooks();
      await this.repairOrphanedLinks();
    });

    // ── Support validation hooks ──────────────────────────────────────────

    // When a group-user mapping is created, validate the user has a role mapping
    this.db.on('bw_support_group_user.afterCreate', async (model: any) => {
      const userId = model.get('user_id');
      try {
        await this.supportService.validateUserRoleMapping(userId);
      } catch (err: any) {
        this.app.logger.warn(`Support: ${err.message}`);
      }
    });

    // Keep runtime instance assignment in sync whenever a runtime task is created.
    this.db.on('bw_runtime_task.afterCreate', async (task: any, options: any) => {
      try {
        // Avoid deadlocks: when task creation happens inside a transaction
        // (e.g. processTransition), assignment sync is already handled there.
        if (options?.transaction) {
          return;
        }
        await this.syncInstanceAssignmentFromTask(task);
      } catch (err: any) {
        this.app.logger.warn(`[bw] bw_runtime_task.afterCreate sync failed: ${err.message}`);
      }
    });

    // ── Propagate definition edits to all linked business collection records ──
    // When a bw_master_definition row is saved (created or updated), bulk-write
    // the denormalized bw_definition_* columns on every business record that
    // already references this definition via bw_definition_id.
    this.db.on('bw_master_definition.afterSave', async (definition: any) => {
      const definitionId = String(definition.get('id') || '');
      if (!definitionId) return;

      const newName = definition.get('name') || '';
      const newCode = definition.get('code') || '';
      const newDescription = definition.get('description') || '';
      const newStatus = definition.get('status') || '';

      setImmediate(async () => {
        try {
          const linkRepo = this.db.getRepository('bw_collection_workflow_link');
          if (!linkRepo) return;

          const links = await linkRepo
            .find({ filter: { definition_id: definitionId }, paginate: false } as any)
            .catch(() => [] as any[]);

          for (const link of links) {
            const collectionName = link.get('collection_name') as string | undefined;
            if (!collectionName) continue;

            const col = this.db.getCollection(collectionName);
            if (!col) continue;

            const repo = this.db.getRepository(collectionName);
            if (!repo) continue;

            try {
              await repo.update({
                filter: { bw_definition_id: definitionId },
                values: {
                  bw_definition_name: newName,
                  bw_definition_code: newCode,
                  bw_definition_description: newDescription,
                  bw_definition_status: newStatus,
                },
              });
              this.app.logger.info(
                `[bw] definition.afterSave: propagated bw_definition_* to ${collectionName} for definition=${definitionId} (name=${newName})`,
              );
            } catch (err: any) {
              this.app.logger.warn(
                `[bw] definition.afterSave: failed to propagate to ${collectionName}: ${err.message}`,
              );
            }
          }
        } catch (err: any) {
          this.app.logger.error(`[bw] bw_master_definition.afterSave hook error: ${err.message}`);
        }
      });
    });

    // Seed form schemas, re-inject workflow fields, and seed master collection metadata on every startup
    this.app.on('afterStart', async () => {
      await this.seedFormSchemas();
      await this.reloadWorkflowFieldInjections();
      await this.seedMasterCollectionMetadata();
    });

    // ── UI TIMING FIX: synchronous middleware for collection create/update ──
    // Problem: setImmediate-deferred hooks mean the HTTP response returns
    // BEFORE the instance is created and writeBack completes, so the UI
    // shows stale (null) workflow fields.
    //
    // Solution: intercept collection:create and collection:update responses.
    // After the core handler runs, wait briefly for the deferred hook to
    // finish, then re-fetch the record so the response carries full data.
    //
    // CRITICAL FIX: Only apply to collections that are actually hooked
    // (this._hookedCollections). Skip all other collections to avoid
    // unnecessary delays and errors on unrelated collections.
    this.app.resourcer.use(
      async (ctx: any, next: any) => {
        await next();

        const resourceName = ctx.action?.resourceName;
        const actionName = ctx.action?.actionName;
        if (!resourceName || !actionName) return;
        if (!['create', 'update'].includes(actionName)) return;

        // === CRITICAL FILTER ===
        // Only apply enrichment to workflow-hooked collections.
        // Skip bw_* collections and any collection that doesn't have auto-sync hooks.
        if (resourceName.startsWith('bw_') || !this._hookedCollections.has(resourceName)) {
          return;
        }

        // The record was just inserted/updated. The setImmediate hooks are
        // queued but haven't executed. We wait a short tick for them to
        // complete, then re-fetch.
        const body = ctx.body;
        if (!body) return;
        const recordId = body?.id ?? body?.data?.id;
        if (!recordId) return;

        // Wait for deferred hooks (instance creation + writeBack)
        // _processingRecords is now set SYNCHRONOUSLY in the afterCreate hook,
        // so we can check immediately — no need to guess with minimum delays.
        await new Promise<void>((resolve) => {
          const guardKey = `${resourceName}:${recordId}`;
          const startTime = Date.now();
          const checkDone = () => {
            if (!this._processingRecords.has(guardKey)) {
              resolve();
            } else if (Date.now() - startTime > 3000) {
              resolve(); // timeout safety
            } else {
              setTimeout(checkDone, 50);
            }
          };
          // Give the setImmediate callbacks one tick to start their async work
          setImmediate(() => checkDone());
        });

        // Re-fetch the record with updated workflow fields
        try {
          const repo = ctx.db.getRepository(resourceName);
          if (repo) {
            const fresh = await repo.findOne({ filterByTk: recordId });
            if (fresh) {
              const data = typeof fresh.toJSON === 'function' ? fresh.toJSON() : fresh;
              // Preserve the response shape
              if (ctx.body?.data) {
                ctx.body.data = data;
              } else {
                ctx.body = data;
              }
            }
          }
        } catch (e: any) {
          this.app.logger.debug(`[bw] UI timing re-fetch failed for ${resourceName}#${recordId}: ${e.message}`);
        }
      },
      { tag: 'bw-sync-response-enrichment', after: 'restApi' },
    );
  }

  private async validateWorkflowConfig(): Promise<void> {
    const health = await this.getWorkflowConfigHealth();
    if (!health.valid) {
      const messages = health.issues.map((i: any) => i.message).join('; ');
      throw new Error(`Invalid workflow config: ${messages}`);
    }
  }

  private async getWorkflowConfigHealth(): Promise<{ valid: boolean; issues: any[] }> {
    const stateRepo = this.db.getRepository('bw_master_state');
    const groupUserRepo = this.db.getRepository('bw_support_group_user');
    if (!stateRepo || !groupUserRepo) {
      return { valid: false, issues: [{ code: 'INVALID_STATE_CONFIG', message: 'Required repositories missing' }] };
    }

    const issues: any[] = [];
    const states = await stateRepo.find({ paginate: false }).catch(() => []);

    for (const s of states) {
      const isEnd = !!s.get('is_end');
      if (isEnd) continue;

      const stateName = String(s.get('name') || s.get('id'));
      const groupId = s.get('assigned_group_id');
      if (!groupId) {
        issues.push({
          code: 'INVALID_STATE_CONFIG',
          state: stateName,
          message: `State "${stateName}" must have assigned_group_id`,
        });
        continue;
      }

      const members = await groupUserRepo
        .find({ filter: { group_id: groupId }, paginate: false, limit: 1 })
        .catch(() => []);
      if (!members || members.length === 0) {
        issues.push({
          code: 'NO_GROUP_USERS',
          state: stateName,
          groupId: String(groupId),
          message: `Invalid workflow config: Group for state "${stateName}" has no users`,
        });
      }
    }

    return { valid: issues.length === 0, issues };
  }

  async install() {
    // Sync all collection tables on first install
    for (const name of ALL_COLLECTIONS) {
      const collection = this.db.getCollection(name);
      if (collection) {
        await collection.sync();
      }
    }

    // Seed form schemas into ui_schemas table
    await this.seedFormSchemas();
  }

  /**
   * Seed key field definitions for plugin-only bw_master_* collections into
   * the NocoBase `fields` metadata table so that AssociationField pickers can
   * discover and display their fields (label columns etc.).
   *
   * Plugin collections loaded from TypeScript files are NOT stored in the
   * `fields` DB table, so the frontend finds them empty when rendering pickers.
   * We persist just the display-relevant fields once on startup.
   */
  private async seedMasterCollectionMetadata() {
    const fieldsRepo = this.db.getRepository('fields');
    if (!fieldsRepo) return;

    const seeds: Array<{
      collectionName: string;
      fields: Array<{ name: string; type: string; interface: string; uiSchema: any; primaryKey?: boolean }>;
    }> = [
      {
        collectionName: 'bw_master_definition',
        fields: [
          {
            name: 'id',
            type: 'uuid',
            interface: 'input',
            primaryKey: true,
            uiSchema: { title: 'ID', 'x-component': 'Input' },
          },
          { name: 'name', type: 'string', interface: 'input', uiSchema: { title: 'Name', 'x-component': 'Input' } },
          { name: 'code', type: 'string', interface: 'input', uiSchema: { title: 'Code', 'x-component': 'Input' } },
          {
            name: 'description',
            type: 'text',
            interface: 'textarea',
            uiSchema: { title: 'Description', 'x-component': 'Input.TextArea' },
          },
          {
            name: 'status',
            type: 'string',
            interface: 'select',
            uiSchema: {
              title: 'Status',
              'x-component': 'Select',
              enum: [
                { label: 'Draft', value: 'draft' },
                { label: 'Active', value: 'active' },
                { label: 'Retired', value: 'retired' },
              ],
            },
          },
        ],
      },
      {
        collectionName: 'bw_master_version',
        fields: [
          {
            name: 'id',
            type: 'uuid',
            interface: 'input',
            primaryKey: true,
            uiSchema: { title: 'ID', 'x-component': 'Input' },
          },
          {
            name: 'version_number',
            type: 'integer',
            interface: 'input',
            uiSchema: { title: 'Version Number', 'x-component': 'Input' },
          },
          {
            name: 'is_active',
            type: 'boolean',
            interface: 'checkbox',
            uiSchema: { title: 'Active', 'x-component': 'Checkbox' },
          },
        ],
      },
      {
        collectionName: 'bw_master_state',
        fields: [
          {
            name: 'id',
            type: 'uuid',
            interface: 'input',
            primaryKey: true,
            uiSchema: { title: 'ID', 'x-component': 'Input' },
          },
          { name: 'name', type: 'string', interface: 'input', uiSchema: { title: 'Name', 'x-component': 'Input' } },
          { name: 'code', type: 'string', interface: 'input', uiSchema: { title: 'Code', 'x-component': 'Input' } },
          {
            name: 'sequence',
            type: 'integer',
            interface: 'input',
            uiSchema: { title: 'Sequence', 'x-component': 'Input' },
          },
          {
            name: 'is_start',
            type: 'boolean',
            interface: 'checkbox',
            uiSchema: { title: 'Start State', 'x-component': 'Checkbox' },
          },
        ],
      },
      {
        collectionName: 'bw_runtime_instance',
        fields: [
          {
            name: 'id',
            type: 'uuid',
            interface: 'input',
            primaryKey: true,
            uiSchema: { title: 'ID', 'x-component': 'Input' },
          },
          {
            name: 'status',
            type: 'string',
            interface: 'select',
            uiSchema: { title: 'Status', 'x-component': 'Select' },
          },
          { name: 'mode', type: 'string', interface: 'select', uiSchema: { title: 'Mode', 'x-component': 'Select' } },
          {
            name: 'collection_name',
            type: 'string',
            interface: 'input',
            uiSchema: { title: 'Collection', 'x-component': 'Input' },
          },
          {
            name: 'record_id',
            type: 'string',
            interface: 'input',
            uiSchema: { title: 'Record ID', 'x-component': 'Input' },
          },
        ],
      },
    ];

    let seededCount = 0;
    for (const seed of seeds) {
      // Ensure the collection itself is in the `collections` metadata table
      // so AssociationField pickers can resolve the target collection schema.
      const collectionsRepo = this.db.getRepository('collections');
      if (collectionsRepo) {
        const existingCol = await collectionsRepo.findOne({ filter: { name: seed.collectionName } }).catch(() => null);
        if (!existingCol) {
          await collectionsRepo
            .create({
              values: {
                key: uid(),
                name: seed.collectionName,
                title:
                  seed.collectionName === 'bw_master_definition'
                    ? 'Workflow Definitions'
                    : seed.collectionName === 'bw_master_version'
                      ? 'Workflow Versions'
                      : seed.collectionName === 'bw_master_state'
                        ? 'Workflow States'
                        : seed.collectionName === 'bw_runtime_instance'
                          ? 'Workflow Instances'
                          : seed.collectionName,
                hidden: true,
                options: {
                  autoGenId: false,
                  filterTargetKey: 'id',
                  origin: '@arcolab/business_workflow',
                  from: 'db2cm',
                },
              },
            })
            .catch((e: any) =>
              this.app.logger.debug(`[bw] seedMaster: could not seed collection ${seed.collectionName}: ${e.message}`),
            );
          seededCount++;
        }
      }

      // Seed field metadata
      for (const f of seed.fields) {
        const existing = await fieldsRepo
          .findOne({ filter: { collectionName: seed.collectionName, name: f.name } })
          .catch(() => null);
        if (existing) continue;

        await fieldsRepo
          .create({
            values: {
              key: uid(),
              collectionName: seed.collectionName,
              name: f.name,
              type: f.type,
              interface: f.interface,
              options: { uiSchema: f.uiSchema, ...(f.primaryKey ? { primaryKey: true } : {}) },
            },
          })
          .catch((e: any) =>
            this.app.logger.debug(`[bw] seedMaster: could not seed ${seed.collectionName}.${f.name}: ${e.message}`),
          );
        seededCount++;
      }
    }

    if (seededCount > 0) {
      this.app.logger.info(`[bw] Seeded ${seededCount} field(s) for bw_master_* collections in metadata table`);
    }
  }

  /**
   * On startup, re-inject bw_workflow_instance fields into every collection
   * that is already attached to an active version.  This ensures the fields
   * survive server restarts (in-memory field definitions are rebuilt).
   *
   * Sources (highest priority first):
   *   1. bw_collection_workflow_link table (explicit definition-based binding)
   *   2. bw_runtime_instance rows (legacy instance-based binding)
   */
  private async reloadWorkflowFieldInjections() {
    try {
      const seen = new Set<string>();
      const missingCollections = new Set<string>();

      // Source 1: explicit definition-based links (definition-first binding)
      const linkRepo = this.db.getRepository('bw_collection_workflow_link');
      if (linkRepo) {
        const links = await linkRepo.find({ paginate: false } as any).catch(() => [] as any[]);
        for (const link of links) {
          const collectionName = link.get('collection_name') as string | undefined;
          if (collectionName && !seen.has(collectionName)) {
            seen.add(collectionName);
            if (!this.db.getCollection(collectionName)) {
              missingCollections.add(collectionName);
              continue;
            }
            await this.injectWorkflowField(collectionName);
            await this.injectRuntimeFields(collectionName);
          }
        }
      }

      // Source 2: scan existing instance rows (legacy / instance-first binding)
      const instanceRepo = this.db.getRepository('bw_runtime_instance');
      if (instanceRepo) {
        const instances = await instanceRepo.find({ paginate: false } as any);
        for (const inst of instances) {
          const collectionName = inst.get('collection_name') as string | undefined;
          if (collectionName && !seen.has(collectionName)) {
            seen.add(collectionName);
            if (!this.db.getCollection(collectionName)) {
              missingCollections.add(collectionName);
              continue;
            }
            // Legacy instance-linked collections may miss definition association
            // metadata; inject both definition + runtime fields for parity.
            await this.injectWorkflowField(collectionName);
            await this.injectRuntimeFields(collectionName);
          }
        }
      }

      this.app.logger.info(
        `[bw] Reloaded workflow field injections for ${seen.size} collection(s): ${[...seen].join(', ')}`,
      );
      if (missingCollections.size) {
        this.app.logger.info(`[bw] Skipped injection for missing collection(s): ${[...missingCollections].join(', ')}`);
      }
    } catch (err: any) {
      this.app.logger.error(`[bw] reloadWorkflowFieldInjections failed: ${err.message}`);
    }
  }

  /**
   * Register afterCreate hooks on business collections that have workflow fields injected.
   * When a new record is created in such a collection and it doesn't already have an instance,
   * auto-create a bw_runtime_instance and link it (Flow A: Collection → Instance).
   *
   * Uses the collection's active workflow version (from bw_master_version where is_active=true
   * and the version's instances reference this collection).
   */
  private async registerCollectionAutoSyncHooks() {
    try {
      const instanceRepo = this.db.getRepository('bw_runtime_instance');
      if (!instanceRepo) return;

      const instances = await instanceRepo.find({ paginate: false } as any);
      const collectionVersionMap = new Map<
        string,
        { definitionId: string; versionId: string; currentStateId?: string }
      >();

      // Priority 0: explicit definition-based links (definition-first binding)
      // These override anything from instance rows for the same collection.
      const linkRepo = this.db.getRepository('bw_collection_workflow_link');
      if (linkRepo) {
        const links = await linkRepo.find({ paginate: false } as any).catch(() => [] as any[]);
        for (const link of links) {
          const cn = link.get('collection_name') as string;
          if (!cn) continue;
          collectionVersionMap.set(cn, {
            definitionId: (link.get('definition_id') as string) || '',
            versionId: (link.get('active_version_id') as string) || '',
          });
        }
      }

      for (const inst of instances) {
        const cn = inst.get('collection_name') as string;
        // Only use instance meta if we don't already have link-table meta
        if (cn && !collectionVersionMap.has(cn)) {
          collectionVersionMap.set(cn, {
            definitionId: inst.get('definition_id') as string,
            versionId: inst.get('version_id') as string,
            currentStateId: inst.get('current_state_id') as string | undefined,
          });
        }
      }

      // Also register hooks for collections that have bw_* fields injected
      // but have no existing instances (e.g. all instances were deleted)
      const fieldsRepo = this.db.getRepository('fields');
      if (fieldsRepo) {
        const injectedFields = await fieldsRepo
          .find({
            filter: { name: 'bw_status' },
            paginate: false,
          } as any)
          .catch(() => [] as any[]);
        for (const f of injectedFields) {
          const cn = f.get('collectionName') as string;
          if (!cn || cn.startsWith('bw_') || collectionVersionMap.has(cn)) continue;
          collectionVersionMap.set(cn, { definitionId: '', versionId: '' });
        }
      }

      for (const [collectionName, meta] of collectionVersionMap) {
        this.registerAutoSyncHookForCollection(collectionName, meta);
      }

      if (this._hookedCollections.size > 0) {
        this.app.logger.info(
          `[bw] Registered auto-sync hooks for ${this._hookedCollections.size} collection(s): ${[
            ...this._hookedCollections,
          ].join(', ')}`,
        );
      }
    } catch (err: any) {
      this.app.logger.error(`[bw] registerCollectionAutoSyncHooks failed: ${err.message}`);
    }
  }

  /**
   * Repair any stale/corrupt instance-↔-record links left over from prior
   * sessions or buggy hook runs.
   *
   * On startup:
   *  1. Find orphaned instances (record_id = NULL) and try to match them to
   *     business records that have a ghost bw_workflow_instance_id or no link.
   *  2. For every linked instance↔record pair, run writeBack to populate
   *     bw_* fields on the business record.
   */
  private async repairOrphanedLinks() {
    try {
      const instanceRepo = this.db.getRepository('bw_runtime_instance');
      if (!instanceRepo) return;

      const orphans = await instanceRepo.find({
        filter: {
          $and: [
            { collection_name: { $ne: null } },
            { collection_name: { $ne: '' } },
            { $or: [{ record_id: null }, { record_id: '' }] },
          ],
        },
        paginate: false,
      } as any);

      if (orphans.length === 0) return;
      this.app.logger.info(`[bw] repairOrphanedLinks: found ${orphans.length} orphaned instance(s)`);

      for (const orphan of orphans) {
        const instanceId = String(orphan.get('id'));
        const collectionName = orphan.get('collection_name') as string;
        try {
          const col = this.db.getCollection(collectionName);
          if (!col) continue;

          const repo = this.db.getRepository(collectionName);
          if (!repo) continue;

          // Look for a record that references this instance or has a ghost ref
          let record: any = null;

          // 1. Record pointing at this instance already
          record = await repo.findOne({ filter: { bw_workflow_instance_id: instanceId } }).catch(() => null);

          // 2. Record with a ghost ref (instance doesn't exist)
          if (!record) {
            const allRecordsWithRef = await repo
              .find({
                filter: {
                  bw_workflow_instance_id: { $ne: null },
                },
                paginate: false,
              } as any)
              .catch(() => [] as any[]);

            for (const r of allRecordsWithRef) {
              const refId = r.get('bw_workflow_instance_id');
              if (!refId) continue;
              const realInstance = await instanceRepo.findOne({ filter: { id: refId } }).catch(() => null);
              if (!realInstance) {
                // Ghost reference — this record's instance doesn't exist
                record = r;
                break;
              }
            }
          }

          // 3. Record with no bw_workflow_instance_id at all (unlinked)
          if (!record) {
            record = await repo
              .findOne({
                filter: {
                  $or: [{ bw_workflow_instance_id: null }, { bw_workflow_instance_id: '' }],
                },
              })
              .catch(() => null);
          }

          if (!record) {
            this.app.logger.debug(
              `[bw] repairOrphanedLinks: no matchable record found for orphan ${instanceId} in ${collectionName}`,
            );
            continue;
          }

          const recordId = String(record.get('id'));
          this.app.logger.info(
            `[bw] repairOrphanedLinks: linking instance ${instanceId} → ${collectionName}#${recordId}`,
          );

          // Link instance → record
          await instanceRepo.update({ filter: { id: instanceId }, values: { record_id: recordId } });

          // Re-fetch and writeBack
          const fresh = await instanceRepo.findOne({ filter: { id: instanceId } });
          if (fresh) {
            await this.writeBackWorkflowFields(collectionName, recordId, fresh);
          }
        } catch (err: any) {
          this.app.logger.warn(`[bw] repairOrphanedLinks: failed for instance ${instanceId}: ${err.message}`);
        }
      }

      this.app.logger.info(`[bw] repairOrphanedLinks: completed`);
    } catch (err: any) {
      this.app.logger.error(`[bw] repairOrphanedLinks failed: ${err.message}`);
    }
  }

  /**
   * Resolve a default workflow definition + version + start-state for a
   * business collection.  Resolution order:
   *   0. bw_collection_workflow_link table (explicit admin-configured binding)
   *   1. Most recent runtime instance already linked to this collection
   *   2. Any active definition that owns an active version (global fallback)
   */
  private async findDefaultWorkflowForCollection(
    collectionName: string,
  ): Promise<{ definitionId: string; versionId: string; startStateId: string | null } | null> {
    try {
      // Strategy 0: explicit collection → definition link (definition-based binding)
      const linkRepo = this.db.getRepository('bw_collection_workflow_link');
      if (linkRepo) {
        const link = await linkRepo.findOne({ filter: { collection_name: collectionName } }).catch(() => null);
        if (link) {
          const defId = link.get('definition_id') as string;
          let verId = link.get('active_version_id') as string | undefined;

          // If stored version is absent, re-resolve the active version
          if (!verId && defId) {
            const versionRepo = this.db.getRepository('bw_master_version');
            if (versionRepo) {
              const av = await versionRepo.findOne({ filter: { definition_id: defId, is_active: true } });
              if (av) verId = av.get('id') as string;
            }
          }

          if (defId && verId) {
            const stateRepo = this.db.getRepository('bw_master_state');
            let startStateId: string | null = null;
            if (stateRepo) {
              const ss = await stateRepo.findOne({ filter: { version_id: verId, is_start: true } });
              if (ss) startStateId = ss.get('id') as string;
            }
            this.app.logger.debug(
              `[bw] findDefaultWorkflow(${collectionName}): resolved via link table def=${defId}, ver=${verId}`,
            );
            return { definitionId: defId, versionId: verId, startStateId };
          }
        }
      }

      // Strategy 1: re-use definition/version from the most recent instance for this collection
      const instanceRepo = this.db.getRepository('bw_runtime_instance');
      if (instanceRepo) {
        const recent = await instanceRepo.findOne({
          filter: { collection_name: collectionName },
          sort: ['-createdAt'],
        });
        if (recent) {
          const defId = recent.get('definition_id') as string;
          const verId = recent.get('version_id') as string;
          if (defId && verId) {
            const stateRepo = this.db.getRepository('bw_master_state');
            let startStateId: string | null = null;
            if (stateRepo) {
              const ss = await stateRepo.findOne({ filter: { version_id: verId, is_start: true } });
              if (ss) startStateId = ss.get('id') as string;
            }
            return { definitionId: defId, versionId: verId, startStateId };
          }
        }
      }

      // Strategy 2: find any active definition → active version
      const versionRepo = this.db.getRepository('bw_master_version');
      if (versionRepo) {
        const activeVersion = await versionRepo.findOne({
          filter: { is_active: true },
          sort: ['-createdAt'],
          appends: ['definition'],
        });
        if (activeVersion) {
          const defId = activeVersion.get('definition_id') as string;
          const verId = activeVersion.get('id') as string;
          if (defId && verId) {
            const stateRepo = this.db.getRepository('bw_master_state');
            let startStateId: string | null = null;
            if (stateRepo) {
              const ss = await stateRepo.findOne({ filter: { version_id: verId, is_start: true } });
              if (ss) startStateId = ss.get('id') as string;
            }
            return { definitionId: defId, versionId: verId, startStateId };
          }
        }
      }
    } catch (err: any) {
      this.app.logger.debug(`[bw] findDefaultWorkflowForCollection(${collectionName}) failed: ${err.message}`);
    }
    return null;
  }

  /**
   * Register afterCreate + afterUpdate hooks on a business collection so that:
   *  - New records automatically get a linked runtime instance (Collection → Instance)
   *  - Edits to the record sync back to the instance (Record → Instance)
   *
   * Hooks are deferred with setImmediate to avoid deadlocking the INSERT/UPDATE
   * transaction (see repo memory: "Sequelize Hook Deadlocks").
   */
  private registerAutoSyncHookForCollection(collectionName: string, meta: { definitionId: string; versionId: string }) {
    if (this._hookedCollections.has(collectionName)) return;
    if (collectionName.startsWith('bw_')) return;

    const collection = this.db.getCollection(collectionName);
    if (!collection) return;

    this._hookedCollections.add(collectionName);

    // ────────────────────────────────────────────────────────────────────────
    // afterCreate: auto-create a bw_runtime_instance for the new record
    // ────────────────────────────────────────────────────────────────────────
    this.db.on(`${collectionName}.afterCreate`, async (record: any) => {
      // Capture values synchronously inside the hook (record may not be
      // accessible after the transaction commits).
      const recordId = String(record.get('id'));
      this.app.logger.info(`[bw] afterCreate SYNC: ${collectionName}#${recordId} — entering hook`);
      const existingInstanceId = record.get('bw_workflow_instance_id') || null;
      const recordDefId = record.get('bw_definition_id') || null;
      const recordVerIdRaw = record.get('bw_version_id') || null;
      const recordStateId = record.get('bw_current_state_id') || null;
      const recordStatus = record.get('bw_status') || null;
      const recordMode = record.get('bw_mode') || null;
      const recordStartedById = record.get('bw_started_by_id') || record.get('createdById') || null;
      const recordStartedAt = record.get('bw_started_at') || null;

      // ── CRITICAL LOOP GUARD ───────────────────────────────────────────
      // If this record was just auto-created by the instance afterSave path,
      // do NOT create another instance — the instance already exists.
      const instanceCreatedKey = `${collectionName}:${recordId}`;
      // Also check the pending key (record id not yet known at mark time)
      const hasPendingMark = [...this._instanceCreatedRecords].some(
        (k) => k.startsWith(`${collectionName}:pending:`) || k === instanceCreatedKey,
      );
      if (hasPendingMark) {
        this.app.logger.debug(
          `[bw] afterCreate: ${collectionName}#${recordId} was created by instance path, skipping instance creation`,
        );
        return;
      }

      // ── Set processing flag SYNCHRONOUSLY so the UI-refresh middleware
      //    can detect that async work is pending BEFORE the response is sent.
      const guardKey = `${collectionName}:${recordId}`;
      this._processingRecords.add(guardKey);

      // Defer instance creation to AFTER the transaction commits.
      setImmediate(async () => {
        try {
          const instanceRepo = this.db.getRepository('bw_runtime_instance');
          if (!instanceRepo) {
            this._processingRecords.delete(guardKey);
            return;
          }

          this.app.logger.info(
            `[bw] afterCreate DEFERRED: ${collectionName}#${recordId} — checking for linked/orphan/new instance`,
          );

          // ── Duplicate prevention ──────────────────────────────────────
          // 1. If record already carries an instance link, verify it exists
          if (existingInstanceId) {
            const existing = await instanceRepo.findOne({ filter: { id: existingInstanceId } }).catch(() => null);
            if (existing) {
              this.app.logger.debug(
                `[bw] afterCreate: ${collectionName}#${recordId} already linked to instance ${existingInstanceId}`,
              );
              // Still run writeBack to ensure bw_workflow_instance_id is set
              try {
                await this.writeBackWorkflowFields(collectionName, recordId, existing);
              } finally {
                this._processingRecords.delete(guardKey);
              }
              return;
            }
          }

          // 2. Check if an instance already points at this record
          const duplicateCheck = await instanceRepo
            .findOne({ filter: { collection_name: collectionName, record_id: recordId } })
            .catch(() => null);
          if (duplicateCheck) {
            this.app.logger.debug(
              `[bw] afterCreate: instance ${duplicateCheck.get('id')} already exists for ${collectionName}#${recordId}`,
            );
            try {
              await this.writeBackWorkflowFields(collectionName, recordId, duplicateCheck);
            } finally {
              this._processingRecords.delete(guardKey);
            }
            return;
          }

          // 3. Check for an orphaned instance (same collection, no record yet)
          //    This handles the race where an instance was created first with
          //    record_id = NULL and the user then adds a record independently.
          const orphaned = await instanceRepo
            .findOne({
              filter: {
                collection_name: collectionName,
                $or: [{ record_id: null }, { record_id: '' }],
              },
              sort: ['-createdAt'],
            })
            .catch(() => null);
          if (orphaned) {
            const orphanedId = String(orphaned.get('id'));
            this.app.logger.info(
              `[bw] afterCreate: linking ${collectionName}#${recordId} to orphaned instance ${orphanedId}`,
            );
            // Ensure defaults on the orphaned instance
            const linkValues: Record<string, any> = { record_id: recordId };
            if (!orphaned.get('started_at')) linkValues.started_at = new Date();
            if (!orphaned.get('status')) linkValues.status = 'in_progress';
            if (!orphaned.get('mode')) linkValues.mode = 'enforced';
            await instanceRepo.update({ filter: { id: orphanedId }, values: linkValues });
            const freshOrphan = await instanceRepo.findOne({ filter: { id: orphanedId } });
            if (freshOrphan) {
              try {
                await this.writeBackWorkflowFields(collectionName, recordId, freshOrphan);
              } finally {
                this._processingRecords.delete(guardKey);
              }
            } else {
              this._processingRecords.delete(guardKey);
            }
            return;
          }

          // ── Resolve definition + version + start state ────────────────
          // NOTE: recordDefId / recordVerIdRaw / recordStateId may be phantom
          // UUIDs from NocoBase's uuid-type default value generator. Always
          // validate against master tables before trusting them.
          let definitionId = '';
          let versionId = '';
          let startStateId: string | null = null;

          // Candidate IDs: prefer record values, fallback to meta
          const candidateDefIds = [recordDefId, meta.definitionId].filter(Boolean);
          const candidateVerIds = [recordVerIdRaw, meta.versionId].filter(Boolean);

          // Validate definition ID by checking it exists in master table
          const defRepo = this.db.getRepository('bw_master_definition');
          for (const cid of candidateDefIds) {
            if (!cid || !defRepo) continue;
            const exists = await defRepo.findOne({ filter: { id: cid } }).catch(() => null);
            if (exists) {
              definitionId = cid;
              break;
            }
          }

          // Validate version ID
          const verRepo = this.db.getRepository('bw_master_version');
          for (const cid of candidateVerIds) {
            if (!cid || !verRepo) continue;
            const exists = await verRepo.findOne({ filter: { id: cid } }).catch(() => null);
            if (exists) {
              versionId = cid;
              break;
            }
          }

          // Validate state ID if present on the record
          if (recordStateId) {
            const stateRepo = this.db.getRepository('bw_master_state');
            if (stateRepo) {
              const exists = await stateRepo.findOne({ filter: { id: recordStateId } }).catch(() => null);
              if (exists) startStateId = recordStateId;
            }
          }

          this.app.logger.info(
            `[bw] afterCreate RESOLVE: validated defId=${definitionId || 'NONE'}, verId=${
              versionId || 'NONE'
            }, stateId=${startStateId || 'NONE'} ` +
              `(from candidates: def=[${candidateDefIds.join(',')}], ver=[${candidateVerIds.join(',')}])`,
          );

          // If the record had an explicit definition but no version, find the active version
          if (definitionId && !versionId) {
            const versionRepo = this.db.getRepository('bw_master_version');
            if (versionRepo) {
              const av = await versionRepo.findOne({ filter: { definition_id: definitionId, is_active: true } });
              if (av) versionId = av.get('id') as string;
            }
          }

          // If we still lack definition OR version, try the global fallback
          if (!definitionId || !versionId) {
            const fallback = await this.findDefaultWorkflowForCollection(collectionName);
            if (fallback) {
              if (!definitionId) definitionId = fallback.definitionId;
              if (!versionId) versionId = fallback.versionId;
              if (!startStateId) startStateId = fallback.startStateId;
            }
          }

          // Absolutely no workflow config available — cannot create instance
          if (!definitionId || !versionId) {
            this.app.logger.debug(
              `[bw] afterCreate: no definition/version resolvable for ${collectionName}#${recordId}, skipping`,
            );
            this._processingRecords.delete(guardKey);
            return;
          }

          // Resolve start state if still unknown
          if (!startStateId && versionId) {
            const stateRepo = this.db.getRepository('bw_master_state');
            if (stateRepo) {
              const ss = await stateRepo.findOne({ filter: { version_id: versionId, is_start: true } });
              if (ss) startStateId = ss.get('id') as string;
            }
          }

          // ── Resolve initial assignment from start state config ─────────
          let initialGroupId: string | null = null;
          let initialAssignedTo: number | string | null = null;
          if (startStateId) {
            const stateRepo = this.db.getRepository('bw_master_state');
            if (stateRepo) {
              const startState = await stateRepo.findOne({ filter: { id: startStateId } });
              if (startState) {
                initialGroupId = (startState.get('assigned_group_id') as string) || null;
                if (initialGroupId) {
                  initialAssignedTo = await this.transitionEngine.resolveAssigneePublic(initialGroupId);
                }
              }
            }
          }

          // ── Create the runtime instance ────────────────────────────────
          // Ensure started_at and started_by are always populated
          const resolvedStartedAt = recordStartedAt || new Date();
          const resolvedStartedBy = recordStartedById || null;

          const newInstance = await instanceRepo.create({
            values: {
              definition_id: definitionId,
              version_id: versionId,
              collection_name: collectionName,
              record_id: recordId,
              current_state_id: startStateId,
              status: recordStatus || 'in_progress',
              mode: recordMode || 'enforced',
              started_at: resolvedStartedAt,
              started_by: resolvedStartedBy,
              assigned_group_id: initialGroupId,
              assigned_to: initialAssignedTo,
            },
          });

          this.app.logger.info(
            `[bw] Auto-created instance ${newInstance.get('id')} for ${collectionName}#${recordId}` +
              ` (def=${definitionId}, ver=${versionId}, state=${startStateId})`,
          );

          // Bootstrap first task + sync instance assignment from task ownership.
          await this.transitionEngine.bootstrapActiveTaskForCurrentState(String(newInstance.get('id')));

          // ── Write back to business record ──────────────────────────────
          // guardKey was set synchronously before setImmediate — no need to re-add
          try {
            await this.writeBackWorkflowFields(collectionName, recordId, newInstance);
          } finally {
            this._processingRecords.delete(guardKey);
          }
        } catch (err: any) {
          this._processingRecords.delete(guardKey);
          this.app.logger.warn(
            `[bw] afterCreate deferred hook failed for ${collectionName}#${recordId}: ${err.message}`,
          );
        }
      });
    });

    // ────────────────────────────────────────────────────────────────────────
    // afterUpdate: sync edits from business record back to runtime instance
    // ────────────────────────────────────────────────────────────────────────
    this.db.on(`${collectionName}.afterUpdate`, async (record: any) => {
      const recordId = String(record.get('id'));
      const guardKey = `${collectionName}:${recordId}`;

      // Skip if this update was triggered by our own writeBack
      if (this._processingRecords.has(guardKey)) return;

      // Capture values synchronously
      const capturedInstanceId = record.get('bw_workflow_instance_id') || null;
      const syncValues: Record<string, any> = {};
      const syncMapping: Array<[string, string]> = [
        ['status', 'bw_status'],
        ['mode', 'bw_mode'],
        ['started_at', 'bw_started_at'],
        ['ended_at', 'bw_ended_at'],
        ['definition_id', 'bw_definition_id'],
        ['version_id', 'bw_version_id'],
        ['current_state_id', 'bw_current_state_id'],
        ['started_by', 'bw_started_by_id'],
      ];
      for (const [instanceField, recordField] of syncMapping) {
        const val = record.get(recordField);
        if (val != null && val !== '' && val !== undefined) {
          syncValues[instanceField] = val;
        }
      }

      // Defer to after the UPDATE transaction commits
      setImmediate(async () => {
        try {
          const instanceRepo = this.db.getRepository('bw_runtime_instance');
          if (!instanceRepo) return;

          // Resolve the linked instance — either from the record's FK or by
          // querying by collection_name + record_id (handles the case where
          // writeBack hasn't set bw_workflow_instance_id yet).
          let inst: any = null;
          if (capturedInstanceId) {
            inst = await instanceRepo.findOne({ filter: { id: capturedInstanceId } }).catch(() => null);
          }
          if (!inst) {
            inst = await instanceRepo
              .findOne({ filter: { collection_name: collectionName, record_id: recordId } })
              .catch(() => null);
          }
          if (!inst) {
            this.app.logger.debug(`[bw] afterUpdate: no instance found for ${collectionName}#${recordId}, skipping`);
            return;
          }

          const instanceId = String(inst.get('id'));

          // Only update if there are changed bw_* fields to sync
          if (Object.keys(syncValues).length > 0) {
            await instanceRepo.update({ filter: { id: instanceId }, values: syncValues });
            this.app.logger.info(
              `[bw] Synced ${collectionName}#${recordId} → instance ${instanceId}: ${Object.keys(syncValues).join(
                ', ',
              )}`,
            );
          }

          // Re-run writeBack for denormalized name fields (definition_name, etc.)
          const freshInst = await instanceRepo.findOne({ filter: { id: instanceId } });
          if (freshInst) {
            this._processingRecords.add(guardKey);
            try {
              await this.writeBackWorkflowFields(collectionName, recordId, freshInst);
            } finally {
              this._processingRecords.delete(guardKey);
            }
          }
        } catch (err: any) {
          this.app.logger.debug(
            `[bw] afterUpdate deferred sync failed for ${collectionName}#${recordId}: ${err.message}`,
          );
        }
      });
    });
  }

  /**
   * Inject definition-level fields into a business collection (called when a definition is connected).
   *
   * Creates ONLY fields corresponding to bw_master_definition:
   *   - bw_definition  (belongsTo → bw_master_definition, FK: bw_definition_id)
   *   - bw_definition_name, bw_definition_code, bw_definition_description, bw_definition_status
   *
   * Runtime/instance fields are NOT created here — use injectRuntimeFields() when an instance starts.
   * Idempotent — safe to call multiple times.
   */
  private async injectWorkflowField(collectionName: string): Promise<void> {
    if (!collectionName || collectionName.startsWith('bw_')) return;

    const collection = this.db.getCollection(collectionName);
    if (!collection) {
      this.app.logger.debug(`[bw] injectWorkflowField skipped, collection not found: ${collectionName}`);
      return;
    }

    const fieldsRepo = this.db.getRepository('fields');
    if (!fieldsRepo) return;

    // ── Definition reference ───────────────────────────────────────────────
    const definitionAssoc = {
      name: 'bw_definition',
      type: 'belongsTo',
      target: 'bw_master_definition',
      foreignKey: 'bw_definition_id',
      targetKey: 'id',
      interface: 'm2o',
      uiSchema: {
        type: 'object',
        title: 'Workflow Definition',
        'x-component': 'AssociationField',
        'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'name' } },
      },
    };

    // ── Denormalized scalars mirroring bw_master_definition fields ─────────
    const definitionScalars: Array<{ name: string; type: string; interface: string; uiSchema: any }> = [
      {
        name: 'bw_definition_name',
        type: 'string',
        interface: 'input',
        uiSchema: { title: 'Workflow Definition', 'x-component': 'Input' },
      },
      {
        name: 'bw_definition_code',
        type: 'string',
        interface: 'input',
        uiSchema: { title: 'Workflow Code', 'x-component': 'Input' },
      },
      {
        name: 'bw_definition_description',
        type: 'text',
        interface: 'textarea',
        uiSchema: { title: 'Workflow Description', 'x-component': 'Input.TextArea' },
      },
      {
        name: 'bw_definition_status',
        type: 'string',
        interface: 'select',
        uiSchema: {
          title: 'Definition Status',
          'x-component': 'Select',
          enum: [
            { label: 'Draft', value: 'draft' },
            { label: 'Active', value: 'active' },
            { label: 'Retired', value: 'retired' },
          ],
        },
      },
    ];

    const allDefinitionFields = [definitionAssoc, ...definitionScalars];
    for (const f of allDefinitionFields) {
      const existing = await fieldsRepo.findOne({ filter: { collectionName, name: f.name } }).catch(() => null);
      if (existing) {
        if (!collection.getField(f.name)) {
          const opts = existing.toJSON ? existing.toJSON() : existing;
          collection.setField(f.name, opts);
        }
        continue;
      }
      const { name, ...rest } = f as any;
      try {
        await fieldsRepo.create({ values: { collectionName, name, ...rest }, context: {} });
      } catch (err: any) {
        if (!err.message?.includes('already exists')) {
          this.app.logger.warn(`[bw] Could not create field ${name} on ${collectionName}: ${err.message}`);
        }
      }
    }

    // Fix: bw_definition_id FK should default to null, not a generated UUID
    try {
      const fkField = await fieldsRepo
        .findOne({ filter: { collectionName, name: 'bw_definition_id' } })
        .catch(() => null);
      if (fkField && fkField.get('type') === 'uuid') {
        const opts = (fkField.get('options') as any) || {};
        if (opts.defaultValue !== null) {
          await fieldsRepo.update({
            filter: { collectionName, name: 'bw_definition_id' },
            values: { options: { ...opts, defaultValue: null } },
          });
        }
      }
    } catch (_) {
      /* best-effort */
    }

    this.app.logger.info(`[bw] Injected definition fields into ${collectionName}`);
  }

  /**
   * Inject runtime/instance-tracking fields into a business collection.
   *
   * Uses NocoBase's standard field-creation pipeline (fieldsRepo.create with
   * context) which triggers the full hook chain:
   *   beforeInitOptions → INSERT → model.load() → afterCreateForForeignKeyField → collection.sync()
   *
   * For belongsTo fields, the FK scalar column (e.g. bw_workflow_instance_id) is
   * automatically created by NocoBase's afterCreateForForeignKeyField hook.
   *
   * Called lazily when an instance starts. Idempotent — safe to call multiple times.
   */
  private async injectRuntimeFields(collectionName: string): Promise<void> {
    if (!collectionName || collectionName.startsWith('bw_')) return;

    const collection = this.db.getCollection(collectionName);
    if (!collection) {
      this.app.logger.debug(`[bw] injectRuntimeFields skipped, collection not found: ${collectionName}`);
      return;
    }

    const fieldsRepo = this.db.getRepository('fields');
    if (!fieldsRepo) return;

    // ── VISIBLE: scalar fields shown in Collection Manager and blocks ──────
    const visibleScalars: Array<{ name: string; type: string; interface: string; uiSchema: any }> = [
      {
        name: 'bw_status',
        type: 'string',
        interface: 'select',
        uiSchema: {
          title: 'Workflow Status',
          'x-component': 'Select',
          enum: [
            { label: 'In Progress', value: 'in_progress' },
            { label: 'Approved', value: 'approved' },
            { label: 'Rejected', value: 'rejected' },
            { label: 'Cancelled', value: 'cancelled' },
            { label: 'Exception', value: 'exception' },
          ],
        },
      },
      {
        name: 'bw_mode',
        type: 'string',
        interface: 'select',
        uiSchema: {
          title: 'Workflow Mode',
          'x-component': 'Select',
          enum: [
            { label: 'Dry Run', value: 'dry_run' },
            { label: 'Enforced', value: 'enforced' },
          ],
        },
      },
      {
        name: 'bw_version_code',
        type: 'string',
        interface: 'input',
        uiSchema: { title: 'Workflow Version', 'x-component': 'Input' },
      },
      {
        name: 'bw_current_state_name',
        type: 'string',
        interface: 'input',
        uiSchema: { title: 'Current State', 'x-component': 'Input' },
      },
      {
        name: 'bw_started_by_name',
        type: 'string',
        interface: 'input',
        uiSchema: { title: 'Started By', 'x-component': 'Input' },
      },
      {
        name: 'bw_started_at',
        type: 'datetime',
        interface: 'datetime',
        uiSchema: { title: 'Started At', 'x-component': 'DatePicker', 'x-component-props': { showTime: true } },
      },
      {
        name: 'bw_ended_at',
        type: 'datetime',
        interface: 'datetime',
        uiSchema: { title: 'Ended At', 'x-component': 'DatePicker', 'x-component-props': { showTime: true } },
      },
    ];

    // ── VISIBLE: belongsTo association fields ──────────────────────────────
    // FK columns (bw_definition_id, bw_version_id, etc.) are automatically
    // created by NocoBase's afterCreateForForeignKeyField hook when these
    // belongsTo fields are created via the standard pipeline.
    const visibleAssoc: Array<{
      name: string;
      type: string;
      target: string;
      foreignKey: string;
      targetKey: string;
      interface: string;
      uiSchema: any;
    }> = [
      {
        name: 'bw_workflow_instance',
        type: 'belongsTo',
        target: 'bw_runtime_instance',
        foreignKey: 'bw_workflow_instance_id',
        targetKey: 'id',
        interface: 'm2o',
        uiSchema: {
          type: 'object',
          title: 'Workflow Instance',
          'x-component': 'AssociationField',
          'x-read-pretty': true,
          'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'status' } },
        },
      },
      {
        name: 'bw_version',
        type: 'belongsTo',
        target: 'bw_master_version',
        foreignKey: 'bw_version_id',
        targetKey: 'id',
        interface: 'm2o',
        uiSchema: {
          type: 'object',
          title: 'Workflow Version',
          'x-component': 'AssociationField',
          'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'version_number' } },
        },
      },
      {
        name: 'bw_current_state',
        type: 'belongsTo',
        target: 'bw_master_state',
        foreignKey: 'bw_current_state_id',
        targetKey: 'id',
        interface: 'm2o',
        uiSchema: {
          type: 'object',
          title: 'Current State',
          'x-component': 'AssociationField',
          'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'name' } },
        },
      },
      {
        name: 'bw_started_by_user',
        type: 'belongsTo',
        target: 'users',
        foreignKey: 'bw_started_by_id',
        targetKey: 'id',
        interface: 'm2o',
        uiSchema: {
          type: 'object',
          title: 'Started By',
          'x-component': 'AssociationField',
          'x-component-props': { multiple: false, fieldNames: { value: 'id', label: 'nickname' } },
        },
      },
    ];

    // ── Create fields via the standard NocoBase pipeline ───────────────────
    // fieldsRepo.create({ context: {} }) triggers the full hook chain:
    //   INSERT → model.load() → collection.setField() → afterCreateForForeignKeyField → collection.sync()
    // This correctly creates both the metadata row AND the physical SQL column.
    // For belongsTo fields, the FK scalar column is auto-created by
    // afterCreateForForeignKeyField (e.g. bw_definition → bw_definition_id).
    //
    // Create scalars first so their columns exist before associations reference them.
    const allFields = [...visibleScalars, ...visibleAssoc];
    for (const f of allFields) {
      const existing = await fieldsRepo.findOne({ filter: { collectionName, name: f.name } }).catch(() => null);

      if (existing) {
        // Field metadata exists — ensure in-memory registration for this run
        if (!collection.getField(f.name)) {
          const opts = existing.toJSON ? existing.toJSON() : existing;
          collection.setField(f.name, opts);
        }
        continue;
      }

      const { name, ...rest } = f as any;
      try {
        await fieldsRepo.create({
          values: { collectionName, name, ...rest },
          context: {},
        });
      } catch (err: any) {
        // FieldNameExistsError is harmless (race or concurrent inject)
        if (!err.message?.includes('already exists')) {
          this.app.logger.warn(`[bw] Could not create field ${name} on ${collectionName}: ${err.message}`);
        }
      }
    }

    // ── Fix: Ensure auto-created UUID FK fields have defaultValue=null ─────
    // NocoBase gives uuid-typed fields a default UUID generator, which causes
    // phantom/random UUIDs on new records. FK fields should be nullable with
    // no default so they are NULL until explicitly set by writeBack.
    const fkFieldNames = visibleAssoc.map((a) => (a as any).foreignKey).filter(Boolean);
    for (const fkName of fkFieldNames) {
      try {
        const fkField = await fieldsRepo.findOne({ filter: { collectionName, name: fkName } }).catch(() => null);
        if (fkField && fkField.get('type') === 'uuid') {
          const opts = (fkField.get('options') as any) || {};
          if (opts.defaultValue !== null) {
            await fieldsRepo.update({
              filter: { collectionName, name: fkName },
              values: { options: { ...opts, defaultValue: null } },
            });
          }
        }
      } catch (_) {
        /* best-effort */
      }
    }

    // ── Reverse hasOne: bw_runtime_instance → collectionName ──────────────
    const reverseFieldName = `${collectionName}Record`;
    const existingReverse = await fieldsRepo
      .findOne({ filter: { collectionName: 'bw_runtime_instance', name: reverseFieldName } })
      .catch(() => null);

    if (!existingReverse) {
      try {
        await fieldsRepo.create({
          values: {
            collectionName: 'bw_runtime_instance',
            name: reverseFieldName,
            type: 'hasOne',
            interface: 'o2o',
            target: collectionName,
            foreignKey: 'bw_workflow_instance_id',
            sourceKey: 'id',
            uiSchema: {
              title: `${collectionName} Record`,
              'x-component': 'AssociationField',
              'x-component-props': { multiple: false },
            },
          },
          context: {},
        });
      } catch (err: any) {
        if (!err.message?.includes('already exists')) {
          this.app.logger.warn(`[bw] Could not create ${reverseFieldName} on bw_runtime_instance: ${err.message}`);
        }
      }
    }

    this.app.logger.info(`[bw] Injected runtime fields into ${collectionName}`);
  }

  /**
   * Write-back all workflow instance scalar and FK values to the linked business record row.
   * Keeps the physical columns in the business table in sync with bw_runtime_instance state.
   *
   * CRITICAL GUARANTEES:
   *  - bw_workflow_instance_id is ALWAYS written (even when other fields are null)
   *  - Fields are injected on-demand if not yet present
   *  - Denormalized display names are resolved from related records
   *  - Re-fetches instance from DB for freshest data
   */
  private async writeBackWorkflowFields(
    collectionName: string,
    recordId: string | number,
    instance: any,
  ): Promise<void> {
    try {
      const col = this.db.getCollection(collectionName);
      if (!col) return;

      // Ensure runtime fields are injected before we write to them
      if (!col.getField('bw_status')) {
        await this.injectRuntimeFields(collectionName);
        // Re-check after injection
        if (!col.getField('bw_status')) {
          this.app.logger.warn(`[bw] writeBack: fields still not injected for ${collectionName}, skipping`);
          return;
        }
      }

      const repo = this.db.getRepository(collectionName);
      if (!repo) return;

      // Re-fetch instance from DB to guarantee we have the latest values
      const instanceRepo = this.db.getRepository('bw_runtime_instance');
      const instanceId = instance.get('id');
      let fresh = instance;
      if (instanceRepo && instanceId) {
        const refetched = await instanceRepo.findOne({ filter: { id: instanceId } });
        if (refetched) fresh = refetched;
      }

      // ── Build values map ────────────────────────────────────────────────
      const values: Record<string, any> = {};

      // bw_workflow_instance_id is ALWAYS set — this is the primary link
      const freshId = fresh.get('id');
      if (freshId) {
        values['bw_workflow_instance_id'] = freshId;
      }

      // Map remaining fields — only write non-null values to avoid clobbering
      const mapping: Array<[string, string]> = [
        ['bw_status', 'status'],
        ['bw_mode', 'mode'],
        ['bw_started_at', 'started_at'],
        ['bw_ended_at', 'ended_at'],
        ['bw_definition_id', 'definition_id'],
        ['bw_version_id', 'version_id'],
        ['bw_current_state_id', 'current_state_id'],
        ['bw_started_by_id', 'started_by'],
      ];

      for (const [targetField, sourceField] of mapping) {
        const val = fresh.get(sourceField);
        if (val != null && val !== '' && val !== undefined) {
          values[targetField] = val;
        }
      }

      // ── Resolve denormalized display names from related records ──────────
      const definitionId = fresh.get('definition_id');
      if (definitionId) {
        try {
          const defRepo = this.db.getRepository('bw_master_definition');
          const def = defRepo ? await defRepo.findOne({ filter: { id: definitionId } }) : null;
          if (def) {
            values['bw_definition_name'] = def.get('name') || '';
            values['bw_definition_code'] = def.get('code') || '';
            values['bw_definition_description'] = def.get('description') || '';
            values['bw_definition_status'] = def.get('status') || '';
          }
        } catch (_) {
          /* skip */
        }
      }

      const versionId = fresh.get('version_id');
      if (versionId) {
        try {
          const verRepo = this.db.getRepository('bw_master_version');
          const ver = verRepo ? await verRepo.findOne({ filter: { id: versionId } }) : null;
          if (ver) values['bw_version_code'] = String(ver.get('version_number') || '');
        } catch (_) {
          /* skip */
        }
      }

      const currentStateId = fresh.get('current_state_id');
      if (currentStateId) {
        try {
          const stateRepo = this.db.getRepository('bw_master_state');
          const state = stateRepo ? await stateRepo.findOne({ filter: { id: currentStateId } }) : null;
          if (state) values['bw_current_state_name'] = state.get('name') || '';
        } catch (_) {
          /* skip */
        }
      }

      const startedBy = fresh.get('started_by');
      if (startedBy) {
        try {
          const userRepo = this.db.getRepository('users');
          const user = userRepo ? await userRepo.findOne({ filter: { id: startedBy } }) : null;
          if (user) values['bw_started_by_name'] = user.get('nickname') || user.get('username') || '';
        } catch (_) {
          /* skip */
        }
      }

      // Must always have at least bw_workflow_instance_id
      if (Object.keys(values).length === 0) {
        this.app.logger.debug(`[bw] writeBack skipped for ${collectionName}#${recordId}: no values to write`);
        return;
      }

      // Validate target record exists before updating
      const existing = await repo.findOne({ filterByTk: recordId }).catch(() => null);
      if (!existing) {
        this.app.logger.warn(`[bw] writeBack: record ${collectionName}#${recordId} not found — skipping`);
        return;
      }

      await repo.update({ filterByTk: recordId, values });
      this.app.logger.info(`[bw] writeBack to ${collectionName}#${recordId}: ${Object.keys(values).join(', ')}`);
    } catch (err: any) {
      this.app.logger.error(`[bw] writeBackWorkflowFields failed for ${collectionName}#${recordId}: ${err.message}`);
    }
  }

  private async syncInstanceAssignmentFromTask(task: any): Promise<void> {
    if (!task) return;

    const instanceId = task.get('instance_id');
    if (!instanceId) return;

    const instanceRepo = this.db.getRepository('bw_runtime_instance');
    if (!instanceRepo) return;

    await instanceRepo.update({
      filter: { id: instanceId },
      values: {
        assigned_group_id: task.get('assigned_group_id') || null,
        assigned_to: task.get('assigned_to') || null,
      },
    });
  }

  private async seedFormSchemas() {
    const repo = this.db.getRepository<UiSchemaRepository>('uiSchemas');
    if (!repo) return;

    const allSchemas = getAllFormSchemas();
    for (const { uid, schema } of allSchemas) {
      try {
        await repo.remove(uid);
      } catch {
        // Schema didn't exist; ignore
      }
      await repo.insert(schema);
    }
  }

  /**
   * Auto-inject WorkflowPanelBlockModel into a BlockGridModel that already
   * contains a Create/Edit form for bw_runtime_instance.
   *
   * @param blockGridUid  The uid of the parent BlockGridModel
   * @param formModelUid  The uid of the form model (used to determine sort order)
   */
  private async injectWorkflowPanelBlock(blockGridUid: string, _formModelUid: string) {
    const flowRepo = this.db.getRepository('flowModels') as any;
    if (!flowRepo) return;

    const treeRepo = this.db.getRepository('flowModelTreePath');
    if (!treeRepo) return;

    // Find direct children of blockGridUid (depth=1) via tree paths
    const childPaths = await treeRepo.find({
      filter: { ancestor: blockGridUid, depth: 1 },
    });
    const childUids = childPaths.map((p: any) => p.get('descendant') as string);

    if (childUids.length > 0) {
      // Check if a WorkflowPanelBlockModel already exists among siblings
      const existing = await flowRepo.find({
        filter: { uid: { $in: childUids }, 'options.use': 'WorkflowPanelBlockModel' },
      });
      if (existing.length > 0) {
        this.app.logger.debug(`[bw] WorkflowPanelBlockModel already exists in BlockGrid ${blockGridUid}`);
        return;
      }
    }

    // Find the max sort among sibling tree paths
    let maxSort = 0;
    for (const cp of childPaths) {
      const sort = (cp.get('sort') as number) ?? 0;
      if (sort > maxSort) maxSort = sort;
    }

    const panelUid = uid();

    // Use upsertModel which handles tree paths correctly
    await flowRepo.upsertModel({
      uid: panelUid,
      use: 'WorkflowPanelBlockModel',
      parentId: blockGridUid,
      subKey: 'items',
      subType: 'array',
      sortIndex: maxSort + 1,
      stepParams: {},
      flowRegistry: {},
    });

    this.app.logger.info(`[bw] Auto-injected WorkflowPanelBlockModel (${panelUid}) into BlockGrid ${blockGridUid}`);
  }

  /**
   * Scan existing flowModels for Create/Edit forms targeting bw_runtime_instance
   * and inject WorkflowPanelBlockModel if missing.
   */
  private async scanAndInjectWorkflowPanels() {
    const flowRepo = this.db.getRepository('flowModels');
    if (!flowRepo) return;

    const treeRepo = this.db.getRepository('flowModelTreePath');
    if (!treeRepo) return;

    // Find all Create/Edit form models for bw_runtime_instance
    const formModels = await flowRepo.find({
      filter: {
        $or: [{ 'options.use': 'CreateFormModel' }, { 'options.use': 'EditFormModel' }],
      },
    });

    for (const fm of formModels) {
      const options = fm.get('options') as any;
      const collectionName = options?.stepParams?.resourceSettings?.init?.collectionName;
      if (collectionName !== 'bw_runtime_instance') continue;

      const formUid = fm.get('uid') as string;
      // Find parent via tree path (depth=1 ancestor)
      const parentPath = await treeRepo.findOne({
        filter: { descendant: formUid, depth: 1 },
      });
      const parentId = parentPath?.get('ancestor') as string;
      if (!parentId) continue;

      try {
        await this.injectWorkflowPanelBlock(parentId, formUid);
      } catch (err: any) {
        this.app.logger.warn(`[bw] scanAndInject failed for BlockGrid ${parentId}: ${err.message}`);
      }
    }
  }

  async afterEnable() {}
  async afterDisable() {}
  async remove() {}
}

export default BusinessWorkflowServer;

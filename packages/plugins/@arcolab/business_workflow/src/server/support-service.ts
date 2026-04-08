/**
 * This file is part of the NocoBase (R) project.
 * Copyright (c) 2020-2024 NocoBase Co., Ltd.
 * Authors: NocoBase Team.
 *
 * This project is dual-licensed under AGPL-3.0 and NocoBase Commercial License.
 * For more information, please refer to: https://www.nocobase.com/agreement.
 */

import { Database } from '@nocobase/database';

/**
 * Support Configuration Service Layer
 *
 * Provides reusable functions for:
 * - Group CRUD
 * - Group ↔ User assignment
 * - Role mapping CRUD
 * - Validation (group has users, user has role mapping)
 */
export class SupportService {
  constructor(private db: Database) {}

  // ── Group CRUD ──────────────────────────────────────────────────────────

  async createGroup(data: { name: string; description?: string; isa95_scope?: string; designation_rule?: any }) {
    const repo = this.db.getRepository('bw_support_group');
    return repo.create({ values: data });
  }

  async updateGroup(
    id: string,
    data: Partial<{ name: string; description: string; isa95_scope: string; designation_rule: any }>,
  ) {
    const repo = this.db.getRepository('bw_support_group');
    await repo.update({ filterByTk: id, values: data });
    return repo.findOne({ filterByTk: id });
  }

  // ── Group ↔ User Assignment ─────────────────────────────────────────────

  async assignUsersToGroup(groupId: string, userIds: string[]) {
    const group = await this.db.getRepository('bw_support_group').findOne({ filterByTk: groupId });
    if (!group) {
      throw new Error(`Group ${groupId} not found`);
    }

    const repo = this.db.getRepository('bw_support_group_user');
    const results = [];

    for (const userId of userIds) {
      // Skip if already assigned
      const existing = await repo.findOne({ filter: { group_id: groupId, user_id: userId } });
      if (!existing) {
        const record = await repo.create({ values: { group_id: groupId, user_id: userId } });
        results.push(record);
      }
    }

    return results;
  }

  async removeUserFromGroup(groupId: string, userId: string) {
    const repo = this.db.getRepository('bw_support_group_user');
    await repo.destroy({ filter: { group_id: groupId, user_id: userId } });
  }

  async getUsersByGroup(groupId: string) {
    const repo = this.db.getRepository('bw_support_group_user');
    return repo.find({
      filter: { group_id: groupId },
      appends: ['user'],
    });
  }

  // ── Role Mapping ────────────────────────────────────────────────────────

  async createOrUpdateRoleMapping(
    userId: string,
    data: { designation?: string; location?: string; isa95_node?: string },
  ) {
    const repo = this.db.getRepository('bw_support_role_mapping');
    const existing = await repo.findOne({ filter: { user_id: userId } });

    if (existing) {
      await repo.update({ filterByTk: existing.get('id'), values: data });
      return repo.findOne({ filterByTk: existing.get('id') });
    }

    return repo.create({ values: { user_id: userId, ...data } });
  }

  // ── Validation ──────────────────────────────────────────────────────────

  /**
   * Validates that a group has at least one user assigned.
   * Throws if zero users.
   */
  async validateGroupHasUsers(groupId: string): Promise<void> {
    const repo = this.db.getRepository('bw_support_group_user');
    const count = await repo.count({ filter: { group_id: groupId } });
    if (count === 0) {
      const group = await this.db.getRepository('bw_support_group').findOne({ filterByTk: groupId });
      const groupName = group?.get('name') || groupId;
      throw new Error(`Group "${groupName}" has no users assigned`);
    }
  }

  /**
   * Validates that a user has a role mapping entry.
   * Throws if no mapping exists.
   */
  async validateUserRoleMapping(userId: string): Promise<void> {
    const repo = this.db.getRepository('bw_support_role_mapping');
    const mapping = await repo.findOne({ filter: { user_id: userId } });
    if (!mapping) {
      throw new Error(`User ${userId} has no role mapping configured`);
    }
  }
}

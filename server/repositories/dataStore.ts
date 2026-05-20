/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
// NOTE:
// The original implementation persisted to `server/data/database.json`.
// This project now persists to MS SQL Server. The repositories have been rewritten
// to query SQL Server directly, but we keep this file for the shared hash helper.

// Low-level helper to hash passwords using SHA256 (simple & secure)
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

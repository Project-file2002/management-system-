/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from '../../src/types';
import { getSqlPool, sql } from '../db/sqlServer';

export class UserRepository {
  public static async getAll(): Promise<User[]> {
    const pool = await getSqlPool();
    const res = await pool.request().query(`
      SELECT user_id, name, email, password_hash, role, status, created_at
      FROM dbo.users
      ORDER BY created_at DESC
    `);
    return res.recordset.map(r => ({
      user_id: r.user_id,
      name: r.name,
      email: r.email,
      password_hash: r.password_hash ?? undefined,
      role: r.role,
      status: r.status,
      created_at: new Date(r.created_at).toISOString(),
    })) as User[];
  }

  public static async getById(userId: string): Promise<User | undefined> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('userId', sql.NVarChar(50), userId)
      .query(`
        SELECT TOP 1 user_id, name, email, password_hash, role, status, created_at
        FROM dbo.users
        WHERE user_id = @userId
      `);
    const r = res.recordset[0];
    if (!r) return undefined;
    return {
      user_id: r.user_id,
      name: r.name,
      email: r.email,
      password_hash: r.password_hash ?? undefined,
      role: r.role,
      status: r.status,
      created_at: new Date(r.created_at).toISOString(),
    } as User;
  }

  public static async getByEmail(email: string): Promise<User | undefined> {
    const pool = await getSqlPool();
    const normalized = email.toLowerCase().trim();
    const res = await pool
      .request()
      .input('email', sql.NVarChar(320), normalized)
      .query(`
        SELECT TOP 1 user_id, name, email, password_hash, role, status, created_at
        FROM dbo.users
        WHERE LOWER(email) = @email
      `);
    const r = res.recordset[0];
    if (!r) return undefined;
    return {
      user_id: r.user_id,
      name: r.name,
      email: r.email,
      password_hash: r.password_hash ?? undefined,
      role: r.role,
      status: r.status,
      created_at: new Date(r.created_at).toISOString(),
    } as User;
  }

  public static async create(user: User): Promise<User> {
    const pool = await getSqlPool();
    await pool
      .request()
      .input('user_id', sql.NVarChar(50), user.user_id)
      .input('name', sql.NVarChar(200), user.name)
      .input('email', sql.NVarChar(320), user.email)
      .input('password_hash', sql.NVarChar(64), user.password_hash ?? null)
      .input('role', sql.NVarChar(20), user.role)
      .input('status', sql.NVarChar(20), user.status)
      .input('created_at', sql.DateTime2(3), new Date(user.created_at))
      .query(`
        INSERT INTO dbo.users (user_id, name, email, password_hash, role, status, created_at)
        VALUES (@user_id, @name, @email, @password_hash, @role, @status, @created_at)
      `);
    return user;
  }

  public static async update(userId: string, updates: Partial<User>): Promise<User | null> {
    const existing = await this.getById(userId);
    if (!existing) return null;

    const merged: User = { ...existing, ...updates } as User;
    const pool = await getSqlPool();
    await pool
      .request()
      .input('user_id', sql.NVarChar(50), userId)
      .input('name', sql.NVarChar(200), merged.name)
      .input('email', sql.NVarChar(320), merged.email)
      .input('password_hash', sql.NVarChar(64), merged.password_hash ?? null)
      .input('role', sql.NVarChar(20), merged.role)
      .input('status', sql.NVarChar(20), merged.status)
      .query(`
        UPDATE dbo.users
        SET name = @name,
            email = @email,
            password_hash = @password_hash,
            role = @role,
            status = @status
        WHERE user_id = @user_id
      `);
    return merged;
  }

  public static async delete(userId: string): Promise<boolean> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('user_id', sql.NVarChar(50), userId)
      .query(`DELETE FROM dbo.users WHERE user_id = @user_id; SELECT @@ROWCOUNT as affected;`);
    const affected = res.recordset?.[0]?.affected ?? 0;
    return affected > 0;
  }
}

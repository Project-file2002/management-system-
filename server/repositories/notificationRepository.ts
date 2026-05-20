/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Notification } from '../../src/types';
import { getSqlPool, sql } from '../db/sqlServer';

export class NotificationRepository {
  public static async getAll(): Promise<Notification[]> {
    const pool = await getSqlPool();
    const res = await pool.request().query(`
      SELECT notification_id, user_id, message, is_read, created_at
      FROM dbo.notifications
      ORDER BY created_at DESC
    `);
    return res.recordset.map(r => ({
      notification_id: r.notification_id,
      user_id: r.user_id,
      message: r.message,
      is_read: Boolean(r.is_read),
      created_at: new Date(r.created_at).toISOString(),
    })) as Notification[];
  }

  public static async getByUser(userId: string): Promise<Notification[]> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('user_id', sql.NVarChar(50), userId)
      .query(`
        SELECT notification_id, user_id, message, is_read, created_at
        FROM dbo.notifications
        WHERE user_id = @user_id
        ORDER BY created_at DESC
      `);
    return res.recordset.map(r => ({
      notification_id: r.notification_id,
      user_id: r.user_id,
      message: r.message,
      is_read: Boolean(r.is_read),
      created_at: new Date(r.created_at).toISOString(),
    })) as Notification[];
  }

  public static async create(notification: Notification): Promise<Notification> {
    const pool = await getSqlPool();
    await pool
      .request()
      .input('notification_id', sql.NVarChar(80), notification.notification_id)
      .input('user_id', sql.NVarChar(50), notification.user_id)
      .input('message', sql.NVarChar(sql.MAX), notification.message)
      .input('is_read', sql.Bit, notification.is_read ? 1 : 0)
      .input('created_at', sql.DateTime2(3), new Date(notification.created_at))
      .query(`
        INSERT INTO dbo.notifications (notification_id, user_id, message, is_read, created_at)
        VALUES (@notification_id, @user_id, @message, @is_read, @created_at)
      `);
    return notification;
  }

  public static async markAsRead(notificationId: string): Promise<boolean> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('notification_id', sql.NVarChar(80), notificationId)
      .query(`
        UPDATE dbo.notifications
        SET is_read = 1
        WHERE notification_id = @notification_id;
        SELECT @@ROWCOUNT as affected;
      `);
    const affected = res.recordset?.[0]?.affected ?? 0;
    return affected > 0;
  }

  public static async markAllAsRead(userId: string): Promise<void> {
    const pool = await getSqlPool();
    await pool
      .request()
      .input('user_id', sql.NVarChar(50), userId)
      .query(`UPDATE dbo.notifications SET is_read = 1 WHERE user_id = @user_id`);
  }

  public static async delete(notificationId: string): Promise<boolean> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('notification_id', sql.NVarChar(80), notificationId)
      .query(`DELETE FROM dbo.notifications WHERE notification_id = @notification_id; SELECT @@ROWCOUNT as affected;`);
    const affected = res.recordset?.[0]?.affected ?? 0;
    return affected > 0;
  }
}

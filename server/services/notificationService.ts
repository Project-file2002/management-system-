/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { NotificationRepository } from '../repositories/notificationRepository';
import { Notification } from '../../src/types';

export class NotificationService {
  public static async create(userId: string, message: string): Promise<Notification> {
    const id = `notif_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const notification: Notification = {
      notification_id: id,
      user_id: userId,
      message,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    return NotificationRepository.create(notification);
  }

  public static async getNotificationsForUser(userId: string): Promise<Notification[]> {
    return NotificationRepository.getByUser(userId);
  }

  public static async markAsRead(notificationId: string): Promise<boolean> {
    return NotificationRepository.markAsRead(notificationId);
  }

  public static async markAllAsRead(userId: string): Promise<void> {
    await NotificationRepository.markAllAsRead(userId);
  }
}

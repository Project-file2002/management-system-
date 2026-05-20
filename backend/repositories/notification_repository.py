"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from typing import List, Optional
from db.database import get_db_cursor
from models.models import Notification

class NotificationRepository:
    @staticmethod
    def get_all() -> List[Notification]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT notification_id, user_id, message, is_read, created_at
                FROM dbo.notifications
                ORDER BY created_at DESC
            """)
            notifications = []
            for row in cursor.fetchall():
                notifications.append(Notification(
                    notification_id=row.notification_id,
                    user_id=row.user_id,
                    message=row.message,
                    is_read=bool(row.is_read),
                    created_at=row.created_at.isoformat() if row.created_at else ''
                ))
            return notifications
        finally:
            conn.close()

    @staticmethod
    def get_by_id(notification_id: str) -> Optional[Notification]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT TOP 1 notification_id, user_id, message, is_read, created_at
                FROM dbo.notifications
                WHERE notification_id = ?
            """, notification_id)
            row = cursor.fetchone()
            if not row:
                return None
            return Notification(
                notification_id=row.notification_id,
                user_id=row.user_id,
                message=row.message,
                is_read=bool(row.is_read),
                created_at=row.created_at.isoformat() if row.created_at else ''
            )
        finally:
            conn.close()

    @staticmethod
    def get_by_user(user_id: str) -> List[Notification]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT notification_id, user_id, message, is_read, created_at
                FROM dbo.notifications
                WHERE user_id = ?
                ORDER BY created_at DESC
            """, user_id)
            notifications = []
            for row in cursor.fetchall():
                notifications.append(Notification(
                    notification_id=row.notification_id,
                    user_id=row.user_id,
                    message=row.message,
                    is_read=bool(row.is_read),
                    created_at=row.created_at.isoformat() if row.created_at else ''
                ))
            return notifications
        finally:
            conn.close()

    @staticmethod
    def create(notification: Notification) -> Notification:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                INSERT INTO dbo.notifications (notification_id, user_id, message, is_read, created_at)
                VALUES (?, ?, ?, ?, ?)
            """, notification.notification_id, notification.user_id, notification.message, 
                notification.is_read, notification.created_at)
            conn.commit()
            return notification
        finally:
            conn.close()

    @staticmethod
    def mark_as_read(notification_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                UPDATE dbo.notifications
                SET is_read = 1
                WHERE notification_id = ?
            """, notification_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    @staticmethod
    def mark_all_as_read(user_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                UPDATE dbo.notifications
                SET is_read = 1
                WHERE user_id = ?
            """, user_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    @staticmethod
    def delete(notification_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("DELETE FROM dbo.notifications WHERE notification_id = ?", notification_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

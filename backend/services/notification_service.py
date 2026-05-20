"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from typing import List
from repositories.notification_repository import NotificationRepository
from models.models import Notification

class NotificationService:
    @staticmethod
    def get_notifications_for_user(user_id: str) -> List[Notification]:
        """Get all notifications for a user."""
        return NotificationRepository.get_by_user(user_id)
    
    @staticmethod
    def mark_as_read(notification_id: str) -> bool:
        """Mark a notification as read."""
        return NotificationRepository.mark_as_read(notification_id)
    
    @staticmethod
    def mark_all_as_read(user_id: str) -> bool:
        """Mark all notifications for a user as read."""
        return NotificationRepository.mark_all_as_read(user_id)
    
    @staticmethod
    def create_notification(notification: Notification) -> Notification:
        """Create a new notification."""
        return NotificationRepository.create(notification)

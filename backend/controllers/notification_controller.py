"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from flask import jsonify, request
from services.notification_service import NotificationService
from models.models import Notification
from services.auth_service import AuthService

class NotificationController:
    @staticmethod
    def get_all():
        try:
            auth_header = request.headers.get('Authorization')
            if not auth_header or not auth_header.startswith('Bearer '):
                return jsonify({'error': 'Unauthorized session.'}), 401
            
            token = auth_header.split(' ')[1]
            payload = AuthService.verify_token(token)
            if not payload:
                return jsonify({'error': 'Unauthorized session.'}), 401
            
            notifications = NotificationService.get_notifications_for_user(payload['userId'])
            return jsonify([n.__dict__ for n in notifications]), 200
        except Exception as e:
            print(f'[NOTIF_CTRL] Get all error: {e}')
            return jsonify({'error': 'Failed retrieving live notifications.'}), 500
    
    @staticmethod
    def mark_all_as_read():
        try:
            auth_header = request.headers.get('Authorization')
            if not auth_header or not auth_header.startswith('Bearer '):
                return jsonify({'error': 'Unauthorized session.'}), 401
            
            token = auth_header.split(' ')[1]
            payload = AuthService.verify_token(token)
            if not payload:
                return jsonify({'error': 'Unauthorized session.'}), 401
            
            success = NotificationService.mark_all_as_read(payload['userId'])
            if success:
                return jsonify({'message': 'All notifications marked read.'}), 200
            return jsonify({'error': 'Failed marking notifications as read.'}), 500
        except Exception as e:
            print(f'[NOTIF_CTRL] Mark all read error: {e}')
            return jsonify({'error': 'Failed reading notifications.'}), 500
    
    @staticmethod
    def mark_as_read(notification_id: str):
        try:
            success = NotificationService.mark_as_read(notification_id)
            if not success:
                return jsonify({'error': 'Notification entry not found.'}), 404
            return jsonify({'message': 'Notification marked read.'}), 200
        except Exception as e:
            print(f'[NOTIF_CTRL] Mark read error: {e}')
            return jsonify({'error': 'Failed logging read event.'}), 500

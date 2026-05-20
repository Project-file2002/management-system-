"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from flask import request, jsonify
from services.auth_service import AuthService
from repositories.user_repository import UserRepository
from models.models import User

class AuthController:
    @staticmethod
    def login():
        try:
            data = request.get_json()
            email = data.get('email')
            password = data.get('password')
            
            if not email or not password:
                return jsonify({'error': 'Email and password are required.'}), 400
            
            result = AuthService.authenticate(email, password)
            if not result:
                return jsonify({'error': 'Invalid email credentials or inactive user account.'}), 401
            
            return jsonify({
                'message': 'Successfully authenticated.',
                'user': result['user'],
                'token': result['token']
            }), 200
        except Exception as e:
            print(f'[AUTH_CTRL] Login error: {e}')
            return jsonify({'error': 'Internal system authentication failure.'}), 500
    
    @staticmethod
    def get_current_session():
        try:
            auth_header = request.headers.get('Authorization')
            if not auth_header or not auth_header.startswith('Bearer '):
                return jsonify({'error': 'Unauthorized session.'}), 401
            
            token = auth_header.split(' ')[1]
            payload = AuthService.verify_token(token)
            if not payload:
                return jsonify({'error': 'Unauthorized session.'}), 401
            
            user = UserRepository.get_by_id(payload['userId'])
            if not user or user.status == 'Inactive':
                return jsonify({'error': 'User slot invalid or suspended.'}), 401
            
            safe_user = {**user.__dict__}
            safe_user.pop('password_hash', None)
            
            return jsonify({'user': safe_user}), 200
        except Exception as e:
            print(f'[AUTH_CTRL] Session error: {e}')
            return jsonify({'error': 'Failed validating active session.'}), 500

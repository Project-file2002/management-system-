"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from flask import jsonify, request
from repositories.user_repository import UserRepository
from models.models import User
from services.auth_service import AuthService

class UserController:
    @staticmethod
    def get_all():
        try:
            users = UserRepository.get_all()
            safe_users = []
            for user in users:
                safe_user = {**user.__dict__}
                safe_user.pop('password_hash', None)
                safe_users.append(safe_user)
            return jsonify(safe_users), 200
        except Exception as e:
            print(f'[USER_CTRL] Get all error: {e}')
            return jsonify({'error': 'Failed retrieving users.'}), 500
    
    @staticmethod
    def get_by_id(user_id: str):
        try:
            user = UserRepository.get_by_id(user_id)
            if not user:
                return jsonify({'error': 'User not found.'}), 404
            safe_user = {**user.__dict__}
            safe_user.pop('password_hash', None)
            return jsonify(safe_user), 200
        except Exception as e:
            print(f'[USER_CTRL] Get by id error: {e}')
            return jsonify({'error': 'Failed retrieving user.'}), 500
    
    @staticmethod
    def create():
        try:
            data = request.get_json()
            user = User(
                user_id=data['user_id'],
                name=data['name'],
                email=data['email'],
                password_hash=AuthService.hash_password(data['password']) if 'password' in data else None,
                role=data['role'],
                status=data.get('status', 'Active'),
                created_at=data.get('created_at', '')
            )
            created_user = UserRepository.create(user)
            safe_user = {**created_user.__dict__}
            safe_user.pop('password_hash', None)
            return jsonify(safe_user), 201
        except Exception as e:
            print(f'[USER_CTRL] Create error: {e}')
            return jsonify({'error': 'Failed creating user.'}), 500
    
    @staticmethod
    def update(user_id: str):
        try:
            data = request.get_json()
            if 'password' in data:
                data['password_hash'] = AuthService.hash_password(data['password'])
                del data['password']
            updated_user = UserRepository.update(user_id, data)
            if not updated_user:
                return jsonify({'error': 'User not found.'}), 404
            safe_user = {**updated_user.__dict__}
            safe_user.pop('password_hash', None)
            return jsonify(safe_user), 200
        except Exception as e:
            print(f'[USER_CTRL] Update error: {e}')
            return jsonify({'error': 'Failed updating user.'}), 500
    
    @staticmethod
    def delete(user_id: str):
        try:
            success = UserRepository.delete(user_id)
            if not success:
                return jsonify({'error': 'User not found.'}), 404
            return jsonify({'message': 'User deleted successfully.'}), 200
        except Exception as e:
            print(f'[USER_CTRL] Delete error: {e}')
            return jsonify({'error': 'Failed deleting user.'}), 500

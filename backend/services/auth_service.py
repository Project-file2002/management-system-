"""
@license
SPDX-License-Identifier: Apache-2.0
"""

import hashlib
import hmac
import base64
import json
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from repositories.user_repository import UserRepository
from models.models import User

SECRET_KEY = 'management_secret_signing_key_2026'

class AuthService:
    @staticmethod
    def hash_password(password: str) -> str:
        """Hash password using SHA256."""
        return hashlib.sha256(password.encode()).hexdigest()
    
    @staticmethod
    def sign_token(user: User) -> str:
        """Sign a JWT-like token."""
        header = base64.urlsafe_b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()).decode()
        payload = {
            "userId": user.user_id,
            "email": user.email,
            "role": user.role,
            "exp": int((datetime.now() + timedelta(hours=24)).timestamp() * 1000)
        }
        payload_b64 = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode()
        
        signature = hmac.new(
            SECRET_KEY.encode(),
            f"{header}.{payload_b64}".encode(),
            hashlib.sha256
        ).digest()
        signature_b64 = base64.urlsafe_b64encode(signature).decode()
        
        return f"{header}.{payload_b64}.{signature_b64}"
    
    @staticmethod
    def verify_token(token: str) -> Optional[Dict[str, Any]]:
        """Verify token signature and expiration."""
        if not token:
            return None
        
        parts = token.split('.')
        if len(parts) != 3:
            return None
        
        header, payload, signature = parts
        expected_signature = hmac.new(
            SECRET_KEY.encode(),
            f"{header}.{payload}".encode(),
            hashlib.sha256
        ).digest()
        expected_signature_b64 = base64.urlsafe_b64encode(expected_signature).decode()
        
        if signature != expected_signature_b64:
            return None
        
        try:
            decoded_payload = json.loads(base64.urlsafe_b64decode(payload.encode()).decode())
            if decoded_payload['exp'] < datetime.now().timestamp() * 1000:
                return None
            return decoded_payload
        except:
            return None
    
    @staticmethod
    def authenticate(email: str, password: str) -> Optional[Dict[str, Any]]:
        """Authenticate user with email and password."""
        user = UserRepository.get_by_email(email)
        if not user or user.status == 'Inactive':
            return None
        
        password_hash = AuthService.hash_password(password)
        if user.password_hash != password_hash:
            return None
        
        token = AuthService.sign_token(user)
        safe_user = {**user.__dict__}
        safe_user.pop('password_hash', None)
        
        return {
            "user": safe_user,
            "token": token
        }

"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from typing import List, Optional
from db.database import get_db_cursor
from models.models import User

class UserRepository:
    @staticmethod
    def get_all() -> List[User]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT user_id, name, email, password_hash, role, status, created_at
                FROM dbo.users
                ORDER BY created_at DESC
            """)
            users = []
            for row in cursor.fetchall():
                users.append(User(
                    user_id=row.user_id,
                    name=row.name,
                    email=row.email,
                    password_hash=row.password_hash if row.password_hash else None,
                    role=row.role,
                    status=row.status,
                    created_at=row.created_at.isoformat() if row.created_at else ''
                ))
            return users
        finally:
            conn.close()

    @staticmethod
    def get_by_id(user_id: str) -> Optional[User]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT TOP 1 user_id, name, email, password_hash, role, status, created_at
                FROM dbo.users
                WHERE user_id = ?
            """, user_id)
            row = cursor.fetchone()
            if not row:
                return None
            return User(
                user_id=row.user_id,
                name=row.name,
                email=row.email,
                password_hash=row.password_hash if row.password_hash else None,
                role=row.role,
                status=row.status,
                created_at=row.created_at.isoformat() if row.created_at else ''
            )
        finally:
            conn.close()

    @staticmethod
    def get_by_email(email: str) -> Optional[User]:
        conn, cursor = get_db_cursor()
        try:
            normalized = email.lower().strip()
            cursor.execute("""
                SELECT TOP 1 user_id, name, email, password_hash, role, status, created_at
                FROM dbo.users
                WHERE LOWER(email) = ?
            """, normalized)
            row = cursor.fetchone()
            if not row:
                return None
            return User(
                user_id=row.user_id,
                name=row.name,
                email=row.email,
                password_hash=row.password_hash if row.password_hash else None,
                role=row.role,
                status=row.status,
                created_at=row.created_at.isoformat() if row.created_at else ''
            )
        finally:
            conn.close()

    @staticmethod
    def create(user: User) -> User:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                INSERT INTO dbo.users (user_id, name, email, password_hash, role, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, user.user_id, user.name, user.email, user.password_hash, user.role, user.status, user.created_at)
            conn.commit()
            return user
        finally:
            conn.close()

    @staticmethod
    def update(user_id: str, updates: dict) -> Optional[User]:
        existing = UserRepository.get_by_id(user_id)
        if not existing:
            return None
        
        merged = {**existing.__dict__, **updates}
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                UPDATE dbo.users
                SET name = ?, email = ?, password_hash = ?, role = ?, status = ?
                WHERE user_id = ?
            """, merged['name'], merged['email'], merged.get('password_hash'), merged['role'], merged['status'], user_id)
            conn.commit()
            return UserRepository.get_by_id(user_id)
        finally:
            conn.close()

    @staticmethod
    def delete(user_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("DELETE FROM dbo.users WHERE user_id = ?", user_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

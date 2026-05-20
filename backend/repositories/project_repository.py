"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from typing import List, Optional
from db.database import get_db_cursor
from models.models import Project, ProjectMember

class ProjectRepository:
    @staticmethod
    def get_all() -> List[Project]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT project_id, project_name, description, start_date, end_date, status, manager_id
                FROM dbo.projects
                ORDER BY start_date DESC
            """)
            projects = []
            for row in cursor.fetchall():
                projects.append(Project(
                    project_id=row.project_id,
                    project_name=row.project_name,
                    description=row.description,
                    start_date=row.start_date.isoformat() if row.start_date else '',
                    end_date=row.end_date.isoformat() if row.end_date else '',
                    status=row.status,
                    manager_id=row.manager_id
                ))
            return projects
        finally:
            conn.close()

    @staticmethod
    def get_by_id(project_id: str) -> Optional[Project]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT TOP 1 project_id, project_name, description, start_date, end_date, status, manager_id
                FROM dbo.projects
                WHERE project_id = ?
            """, project_id)
            row = cursor.fetchone()
            if not row:
                return None
            return Project(
                project_id=row.project_id,
                project_name=row.project_name,
                description=row.description,
                start_date=row.start_date.isoformat() if row.start_date else '',
                end_date=row.end_date.isoformat() if row.end_date else '',
                status=row.status,
                manager_id=row.manager_id
            )
        finally:
            conn.close()

    @staticmethod
    def create(project: Project) -> Project:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                INSERT INTO dbo.projects (project_id, project_name, description, start_date, end_date, status, manager_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            """, project.project_id, project.project_name, project.description, 
                project.start_date, project.end_date, project.status, project.manager_id)
            conn.commit()
            return project
        finally:
            conn.close()

    @staticmethod
    def update(project_id: str, updates: dict) -> Optional[Project]:
        existing = ProjectRepository.get_by_id(project_id)
        if not existing:
            return None
        
        merged = {**existing.__dict__, **updates}
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                UPDATE dbo.projects
                SET project_name = ?, description = ?, start_date = ?, end_date = ?, status = ?, manager_id = ?
                WHERE project_id = ?
            """, merged['project_name'], merged['description'], merged['start_date'], 
                merged['end_date'], merged['status'], merged['manager_id'], project_id)
            conn.commit()
            return ProjectRepository.get_by_id(project_id)
        finally:
            conn.close()

    @staticmethod
    def delete(project_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("DELETE FROM dbo.projects WHERE project_id = ?", project_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

class ProjectMemberRepository:
    @staticmethod
    def get_by_project(project_id: str) -> List[ProjectMember]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT id, project_id, user_id
                FROM dbo.project_members
                WHERE project_id = ?
            """, project_id)
            members = []
            for row in cursor.fetchall():
                members.append(ProjectMember(
                    id=row.id,
                    project_id=row.project_id,
                    user_id=row.user_id
                ))
            return members
        finally:
            conn.close()

    @staticmethod
    def add_member(member: ProjectMember) -> ProjectMember:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                INSERT INTO dbo.project_members (id, project_id, user_id)
                VALUES (?, ?, ?)
            """, member.id, member.project_id, member.user_id)
            conn.commit()
            return member
        finally:
            conn.close()

    @staticmethod
    def remove_member(project_id: str, user_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                DELETE FROM dbo.project_members 
                WHERE project_id = ? AND user_id = ?
            """, project_id, user_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

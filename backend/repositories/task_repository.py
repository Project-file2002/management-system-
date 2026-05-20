"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from typing import List, Optional
from db.database import get_db_cursor
from models.models import Task, TaskDependency

class TaskRepository:
    @staticmethod
    def get_all() -> List[Task]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT task_id, project_id, assigned_to, assigned_by, title, description, 
                       priority, status, deadline, created_at
                FROM dbo.tasks
                ORDER BY created_at DESC
            """)
            tasks = []
            for row in cursor.fetchall():
                tasks.append(Task(
                    task_id=row.task_id,
                    project_id=row.project_id,
                    assigned_to=row.assigned_to,
                    assigned_by=row.assigned_by,
                    title=row.title,
                    description=row.description,
                    priority=row.priority,
                    status=row.status,
                    deadline=row.deadline.isoformat() if row.deadline else '',
                    created_at=row.created_at.isoformat() if row.created_at else ''
                ))
            return tasks
        finally:
            conn.close()

    @staticmethod
    def get_by_id(task_id: str) -> Optional[Task]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT TOP 1 task_id, project_id, assigned_to, assigned_by, title, description, 
                       priority, status, deadline, created_at
                FROM dbo.tasks
                WHERE task_id = ?
            """, task_id)
            row = cursor.fetchone()
            if not row:
                return None
            return Task(
                task_id=row.task_id,
                project_id=row.project_id,
                assigned_to=row.assigned_to,
                assigned_by=row.assigned_by,
                title=row.title,
                description=row.description,
                priority=row.priority,
                status=row.status,
                deadline=row.deadline.isoformat() if row.deadline else '',
                created_at=row.created_at.isoformat() if row.created_at else ''
            )
        finally:
            conn.close()

    @staticmethod
    def get_by_project(project_id: str) -> List[Task]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT task_id, project_id, assigned_to, assigned_by, title, description, 
                       priority, status, deadline, created_at
                FROM dbo.tasks
                WHERE project_id = ?
                ORDER BY created_at DESC
            """, project_id)
            tasks = []
            for row in cursor.fetchall():
                tasks.append(Task(
                    task_id=row.task_id,
                    project_id=row.project_id,
                    assigned_to=row.assigned_to,
                    assigned_by=row.assigned_by,
                    title=row.title,
                    description=row.description,
                    priority=row.priority,
                    status=row.status,
                    deadline=row.deadline.isoformat() if row.deadline else '',
                    created_at=row.created_at.isoformat() if row.created_at else ''
                ))
            return tasks
        finally:
            conn.close()

    @staticmethod
    def create(task: Task) -> Task:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                INSERT INTO dbo.tasks (task_id, project_id, assigned_to, assigned_by, title, description, 
                                      priority, status, deadline, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, task.task_id, task.project_id, task.assigned_to, task.assigned_by, task.title, 
                task.description, task.priority, task.status, task.deadline, task.created_at)
            conn.commit()
            return task
        finally:
            conn.close()

    @staticmethod
    def update(task_id: str, updates: dict) -> Optional[Task]:
        existing = TaskRepository.get_by_id(task_id)
        if not existing:
            return None
        
        merged = {**existing.__dict__, **updates}
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                UPDATE dbo.tasks
                SET assigned_to = ?, assigned_by = ?, title = ?, description = ?, 
                    priority = ?, status = ?, deadline = ?
                WHERE task_id = ?
            """, merged['assigned_to'], merged['assigned_by'], merged['title'], merged['description'],
                merged['priority'], merged['status'], merged['deadline'], task_id)
            conn.commit()
            return TaskRepository.get_by_id(task_id)
        finally:
            conn.close()

    @staticmethod
    def delete(task_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("DELETE FROM dbo.tasks WHERE task_id = ?", task_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

class TaskDependencyRepository:
    @staticmethod
    def get_by_task(task_id: str) -> List[TaskDependency]:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                SELECT task_id, depends_on_task_id
                FROM dbo.task_dependencies
                WHERE task_id = ?
            """, task_id)
            dependencies = []
            for row in cursor.fetchall():
                dependencies.append(TaskDependency(
                    task_id=row.task_id,
                    depends_on_task_id=row.depends_on_task_id
                ))
            return dependencies
        finally:
            conn.close()

    @staticmethod
    def add_dependency(dependency: TaskDependency) -> TaskDependency:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                INSERT INTO dbo.task_dependencies (task_id, depends_on_task_id)
                VALUES (?, ?)
            """, dependency.task_id, dependency.depends_on_task_id)
            conn.commit()
            return dependency
        finally:
            conn.close()

    @staticmethod
    def remove_dependency(task_id: str, depends_on_task_id: str) -> bool:
        conn, cursor = get_db_cursor()
        try:
            cursor.execute("""
                DELETE FROM dbo.task_dependencies 
                WHERE task_id = ? AND depends_on_task_id = ?
            """, task_id, depends_on_task_id)
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

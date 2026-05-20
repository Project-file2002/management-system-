"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from flask import jsonify, request
from repositories.task_repository import TaskRepository, TaskDependencyRepository
from models.models import Task, TaskDependency

class TaskController:
    @staticmethod
    def get_all():
        try:
            tasks = TaskRepository.get_all()
            return jsonify([t.__dict__ for t in tasks]), 200
        except Exception as e:
            print(f'[TASK_CTRL] Get all error: {e}')
            return jsonify({'error': 'Failed retrieving tasks.'}), 500
    
    @staticmethod
    def get_by_id(task_id: str):
        try:
            task = TaskRepository.get_by_id(task_id)
            if not task:
                return jsonify({'error': 'Task not found.'}), 404
            return jsonify(task.__dict__), 200
        except Exception as e:
            print(f'[TASK_CTRL] Get by id error: {e}')
            return jsonify({'error': 'Failed retrieving task.'}), 500
    
    @staticmethod
    def get_by_project(project_id: str):
        try:
            tasks = TaskRepository.get_by_project(project_id)
            return jsonify([t.__dict__ for t in tasks]), 200
        except Exception as e:
            print(f'[TASK_CTRL] Get by project error: {e}')
            return jsonify({'error': 'Failed retrieving tasks.'}), 500
    
    @staticmethod
    def create():
        try:
            data = request.get_json()
            task = Task(
                task_id=data['task_id'],
                project_id=data['project_id'],
                assigned_to=data['assigned_to'],
                assigned_by=data['assigned_by'],
                title=data['title'],
                description=data['description'],
                priority=data['priority'],
                status=data['status'],
                deadline=data['deadline'],
                created_at=data.get('created_at', '')
            )
            created_task = TaskRepository.create(task)
            return jsonify(created_task.__dict__), 201
        except Exception as e:
            print(f'[TASK_CTRL] Create error: {e}')
            return jsonify({'error': 'Failed creating task.'}), 500
    
    @staticmethod
    def update(task_id: str):
        try:
            data = request.get_json()
            updated_task = TaskRepository.update(task_id, data)
            if not updated_task:
                return jsonify({'error': 'Task not found.'}), 404
            return jsonify(updated_task.__dict__), 200
        except Exception as e:
            print(f'[TASK_CTRL] Update error: {e}')
            return jsonify({'error': 'Failed updating task.'}), 500
    
    @staticmethod
    def delete(task_id: str):
        try:
            success = TaskRepository.delete(task_id)
            if not success:
                return jsonify({'error': 'Task not found.'}), 404
            return jsonify({'message': 'Task deleted successfully.'}), 200
        except Exception as e:
            print(f'[TASK_CTRL] Delete error: {e}')
            return jsonify({'error': 'Failed deleting task.'}), 500
    
    @staticmethod
    def get_dependencies(task_id: str):
        try:
            dependencies = TaskDependencyRepository.get_by_task(task_id)
            return jsonify([d.__dict__ for d in dependencies]), 200
        except Exception as e:
            print(f'[TASK_CTRL] Get dependencies error: {e}')
            return jsonify({'error': 'Failed retrieving task dependencies.'}), 500
    
    @staticmethod
    def add_dependency():
        try:
            data = request.get_json()
            dependency = TaskDependency(
                task_id=data['task_id'],
                depends_on_task_id=data['depends_on_task_id']
            )
            created_dependency = TaskDependencyRepository.add_dependency(dependency)
            return jsonify(created_dependency.__dict__), 201
        except Exception as e:
            print(f'[TASK_CTRL] Add dependency error: {e}')
            return jsonify({'error': 'Failed adding task dependency.'}), 500
    
    @staticmethod
    def remove_dependency(task_id: str, depends_on_task_id: str):
        try:
            success = TaskDependencyRepository.remove_dependency(task_id, depends_on_task_id)
            if not success:
                return jsonify({'error': 'Task dependency not found.'}), 404
            return jsonify({'message': 'Task dependency removed successfully.'}), 200
        except Exception as e:
            print(f'[TASK_CTRL] Remove dependency error: {e}')
            return jsonify({'error': 'Failed removing task dependency.'}), 500

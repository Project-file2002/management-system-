"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from flask import jsonify, request
from repositories.project_repository import ProjectRepository, ProjectMemberRepository
from models.models import Project, ProjectMember

class ProjectController:
    @staticmethod
    def get_all():
        try:
            projects = ProjectRepository.get_all()
            return jsonify([p.__dict__ for p in projects]), 200
        except Exception as e:
            print(f'[PROJECT_CTRL] Get all error: {e}')
            return jsonify({'error': 'Failed retrieving projects.'}), 500
    
    @staticmethod
    def get_by_id(project_id: str):
        try:
            project = ProjectRepository.get_by_id(project_id)
            if not project:
                return jsonify({'error': 'Project not found.'}), 404
            return jsonify(project.__dict__), 200
        except Exception as e:
            print(f'[PROJECT_CTRL] Get by id error: {e}')
            return jsonify({'error': 'Failed retrieving project.'}), 500
    
    @staticmethod
    def create():
        try:
            data = request.get_json()
            project = Project(
                project_id=data['project_id'],
                project_name=data['project_name'],
                description=data['description'],
                start_date=data['start_date'],
                end_date=data['end_date'],
                status=data['status'],
                manager_id=data['manager_id']
            )
            created_project = ProjectRepository.create(project)
            return jsonify(created_project.__dict__), 201
        except Exception as e:
            print(f'[PROJECT_CTRL] Create error: {e}')
            return jsonify({'error': 'Failed creating project.'}), 500
    
    @staticmethod
    def update(project_id: str):
        try:
            data = request.get_json()
            updated_project = ProjectRepository.update(project_id, data)
            if not updated_project:
                return jsonify({'error': 'Project not found.'}), 404
            return jsonify(updated_project.__dict__), 200
        except Exception as e:
            print(f'[PROJECT_CTRL] Update error: {e}')
            return jsonify({'error': 'Failed updating project.'}), 500
    
    @staticmethod
    def delete(project_id: str):
        try:
            success = ProjectRepository.delete(project_id)
            if not success:
                return jsonify({'error': 'Project not found.'}), 404
            return jsonify({'message': 'Project deleted successfully.'}), 200
        except Exception as e:
            print(f'[PROJECT_CTRL] Delete error: {e}')
            return jsonify({'error': 'Failed deleting project.'}), 500
    
    @staticmethod
    def get_members(project_id: str):
        try:
            members = ProjectMemberRepository.get_by_project(project_id)
            return jsonify([m.__dict__ for m in members]), 200
        except Exception as e:
            print(f'[PROJECT_CTRL] Get members error: {e}')
            return jsonify({'error': 'Failed retrieving project members.'}), 500
    
    @staticmethod
    def add_member():
        try:
            data = request.get_json()
            member = ProjectMember(
                id=data['id'],
                project_id=data['project_id'],
                user_id=data['user_id']
            )
            created_member = ProjectMemberRepository.add_member(member)
            return jsonify(created_member.__dict__), 201
        except Exception as e:
            print(f'[PROJECT_CTRL] Add member error: {e}')
            return jsonify({'error': 'Failed adding project member.'}), 500
    
    @staticmethod
    def remove_member(project_id: str, user_id: str):
        try:
            success = ProjectMemberRepository.remove_member(project_id, user_id)
            if not success:
                return jsonify({'error': 'Project member not found.'}), 404
            return jsonify({'message': 'Project member removed successfully.'}), 200
        except Exception as e:
            print(f'[PROJECT_CTRL] Remove member error: {e}')
            return jsonify({'error': 'Failed removing project member.'}), 500

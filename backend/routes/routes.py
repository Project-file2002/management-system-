"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from flask import Blueprint
from controllers.auth_controller import AuthController
from controllers.user_controller import UserController
from controllers.project_controller import ProjectController
from controllers.task_controller import TaskController
from controllers.expense_controller import ExpenseController
from controllers.notification_controller import NotificationController
from services.auth_service import AuthService

# Create blueprints
auth_bp = Blueprint('auth', __name__)
users_bp = Blueprint('users', __name__)
projects_bp = Blueprint('projects', __name__)
tasks_bp = Blueprint('tasks', __name__)
expenses_bp = Blueprint('expenses', __name__)
notifications_bp = Blueprint('notifications', __name__)

# Auth routes
auth_bp.route('/login', methods=['POST'])(AuthController.login)
auth_bp.route('/session', methods=['GET'])(AuthController.get_current_session)

# User routes
users_bp.route('/', methods=['GET'])(UserController.get_all)
users_bp.route('/<user_id>', methods=['GET'])(UserController.get_by_id)
users_bp.route('/', methods=['POST'])(UserController.create)
users_bp.route('/<user_id>', methods=['PUT'])(UserController.update)
users_bp.route('/<user_id>', methods=['DELETE'])(UserController.delete)

# Project routes
projects_bp.route('/', methods=['GET'])(ProjectController.get_all)
projects_bp.route('/<project_id>', methods=['GET'])(ProjectController.get_by_id)
projects_bp.route('/', methods=['POST'])(ProjectController.create)
projects_bp.route('/<project_id>', methods=['PUT'])(ProjectController.update)
projects_bp.route('/<project_id>', methods=['DELETE'])(ProjectController.delete)
projects_bp.route('/<project_id>/members', methods=['GET'])(ProjectController.get_members)
projects_bp.route('/members', methods=['POST'])(ProjectController.add_member)
projects_bp.route('/<project_id>/members/<user_id>', methods=['DELETE'])(ProjectController.remove_member)

# Task routes
tasks_bp.route('/', methods=['GET'])(TaskController.get_all)
tasks_bp.route('/<task_id>', methods=['GET'])(TaskController.get_by_id)
tasks_bp.route('/project/<project_id>', methods=['GET'])(TaskController.get_by_project)
tasks_bp.route('/', methods=['POST'])(TaskController.create)
tasks_bp.route('/<task_id>', methods=['PUT'])(TaskController.update)
tasks_bp.route('/<task_id>', methods=['DELETE'])(TaskController.delete)
tasks_bp.route('/<task_id>/dependencies', methods=['GET'])(TaskController.get_dependencies)
tasks_bp.route('/dependencies', methods=['POST'])(TaskController.add_dependency)
tasks_bp.route('/<task_id>/dependencies/<depends_on_task_id>', methods=['DELETE'])(TaskController.remove_dependency)

# Expense routes
expenses_bp.route('/', methods=['GET'])(ExpenseController.get_all)
expenses_bp.route('/<expense_id>', methods=['GET'])(ExpenseController.get_by_id)
expenses_bp.route('/user/<user_id>', methods=['GET'])(ExpenseController.get_by_user)
expenses_bp.route('/', methods=['POST'])(ExpenseController.create)
expenses_bp.route('/<expense_id>', methods=['PUT'])(ExpenseController.update)
expenses_bp.route('/<expense_id>', methods=['DELETE'])(ExpenseController.delete)

# Notification routes
notifications_bp.route('/', methods=['GET'])(NotificationController.get_all)
notifications_bp.route('/read-all', methods=['POST'])(NotificationController.mark_all_as_read)
notifications_bp.route('/<notification_id>/read', methods=['PATCH'])(NotificationController.mark_as_read)

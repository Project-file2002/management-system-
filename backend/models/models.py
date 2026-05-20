"""
@license
SPDX-License-Identifier: Apache-2.0
"""

from dataclasses import dataclass
from datetime import datetime
from typing import Optional

@dataclass
class User:
    user_id: str
    name: str
    email: str
    password_hash: Optional[str]
    role: str  # 'Admin', 'Manager', 'Employee'
    status: str  # 'Active', 'Inactive'
    created_at: str

@dataclass
class Project:
    project_id: str
    project_name: str
    description: str
    start_date: str
    end_date: str
    status: str  # 'NotStarted', 'Active', 'Completed', 'OnHold'
    manager_id: str

@dataclass
class ProjectMember:
    id: str
    project_id: str
    user_id: str

@dataclass
class Task:
    task_id: str
    project_id: str
    assigned_to: str
    assigned_by: str
    title: str
    description: str
    priority: str  # 'Low', 'Medium', 'High', 'Urgent'
    status: str  # 'Todo', 'InProgress', 'Review', 'Done'
    deadline: str
    created_at: str

@dataclass
class TaskDependency:
    task_id: str
    depends_on_task_id: str

@dataclass
class Expense:
    expense_id: str
    user_id: str
    project_id: str
    amount: float
    category: str
    description: str
    bill_path: Optional[str]
    bill_name: Optional[str]
    status: str  # 'Pending', 'Approved', 'Rejected'
    submitted_at: str
    approved_by: Optional[str]

@dataclass
class Notification:
    notification_id: str
    user_id: str
    message: str
    is_read: bool
    created_at: str

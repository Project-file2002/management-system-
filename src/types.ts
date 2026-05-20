/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'Admin' | 'Manager' | 'Employee';

export interface User {
  user_id: string;
  name: string;
  email: string;
  password_hash?: string; // Excluded in client-side responses
  role: UserRole;
  status: 'Active' | 'Inactive';
  created_at: string;
}

export interface Role {
  role_id: string;
  role_name: UserRole;
}

export interface Project {
  project_id: string;
  project_name: string;
  description: string;
  start_date: string;
  end_date: string;
  status: 'NotStarted' | 'Active' | 'Completed' | 'OnHold';
  manager_id: string;
  manager_name?: string; // Resolved from members or users table
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  role?: UserRole;
}

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TaskStatus = 'Todo' | 'InProgress' | 'Review' | 'Done';

export interface Task {
  task_id: string;
  project_id: string;
  project_name?: string;
  assigned_to: string; // user_id
  assigned_to_name?: string;
  assigned_by: string; // user_id
  assigned_by_name?: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string;
  created_at: string;
  dependencies?: string[]; // array of task_id's that must be 'Done'
}

export type ExpenseStatus = 'Pending' | 'Approved' | 'Rejected';

export interface Expense {
  expense_id: string;
  user_id: string;
  user_name?: string;
  project_id: string;
  project_name?: string;
  amount: number;
  category: string;
  description: string;
  bill_path?: string; // Location or mock file content URI (e.g. data:image/png;base64)
  bill_name?: string;
  status: ExpenseStatus;
  submitted_at: string;
  approved_by?: string; // user_id (Manager)
  approved_by_name?: string;
}

export interface Notification {
  notification_id: string;
  user_id: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
}

export interface SystemStats {
  totalUsers: number;
  totalProjects: number;
  totalTasks: number;
  totalExpenses: number;
  pendingExpensesAmount: number;
  approvedExpensesAmount: number;
}

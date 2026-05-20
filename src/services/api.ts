/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User, Project, ProjectMember, Task, Expense, Notification, SystemStats, UserRole, TaskStatus, ExpenseStatus } from '../types';

const API_BASE = (import.meta.env as any).VITE_API_BASE || '/api';

function getHeaders(): HeadersInit {
  const token = localStorage.getItem('mgmt_auth_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const mergedOptions = {
    ...options,
    headers: {
      ...getHeaders(),
      ...(options.headers || {}),
    },
  };

  const response = await fetch(`${API_BASE}${url}`, mergedOptions);

  if (!response.ok) {
    let errorMsg = 'An unexpected server error occurred.';
    try {
      const data = await response.json();
      errorMsg = data.error || errorMsg;
    } catch {
      // Non-json response
    }
    throw new Error(errorMsg);
  }

  // Handle empty or 204 responses
  if (response.status === 204) {
    return {} as T;
  }

  return response.json() as Promise<T>;
}

export const apiService = {
  // Authentication Module
  auth: {
    login: async (email: string, passwordUnencoded: string): Promise<{ user: User; token: string }> => {
      const res = await request<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: passwordUnencoded }),
      });
      localStorage.setItem('mgmt_auth_token', res.token);
      return res;
    },
    logout: () => {
      localStorage.removeItem('mgmt_auth_token');
    },
    getSession: async (): Promise<{ user: User }> => {
      return request<{ user: User }>('/auth/session', { method: 'GET' });
    },
  },

  // User Management Module
  users: {
    getAll: async (): Promise<User[]> => {
      return request<User[]>('/users');
    },
    create: async (userData: Omit<User, 'user_id' | 'created_at'> & { password?: string }): Promise<{ user: User }> => {
      return request<{ user: User }>('/users', {
        method: 'POST',
        body: JSON.stringify(userData),
      });
    },
    update: async (userId: string, userData: Partial<User> & { password?: string }): Promise<{ user: User }> => {
      return request<{ user: User }>(`/users/${userId}`, {
        method: 'PUT',
        body: JSON.stringify(userData),
      });
    },
    delete: async (userId: string): Promise<{ message: string }> => {
      return request<{ message: string }>(`/users/${userId}`, { method: 'DELETE' });
    },
  },

  // Project Management Module
  projects: {
    getAll: async (): Promise<Project[]> => {
      return request<Project[]>('/projects');
    },
    getById: async (id: string): Promise<Project> => {
      return request<Project>(`/projects/${id}`);
    },
    create: async (projData: Omit<Project, 'project_id'>): Promise<{ project: Project }> => {
      return request<{ project: Project }>('/projects', {
        method: 'POST',
        body: JSON.stringify(projData),
      });
    },
    update: async (id: string, projData: Partial<Project>): Promise<{ project: Project }> => {
      return request<{ project: Project }>(`/projects/${id}`, {
        method: 'PUT',
        body: JSON.stringify(projData),
      });
    },
    delete: async (id: string): Promise<{ message: string }> => {
      return request<{ message: string }>(`/projects/${id}`, { method: 'DELETE' });
    },
    getMembers: async (id: string): Promise<ProjectMember[]> => {
      return request<ProjectMember[]>(`/projects/${id}/members`);
    },
    assignMembers: async (id: string, userIds: string[]): Promise<{ members: ProjectMember[] }> => {
      return request<{ members: ProjectMember[] }>(`/projects/${id}/members`, {
        method: 'POST',
        body: JSON.stringify({ userIds }),
      });
    },
  },

  // Task Management Module
  tasks: {
    getAll: async (): Promise<Task[]> => {
      return request<Task[]>('/tasks');
    },
    getById: async (id: string): Promise<Task> => {
      return request<Task>(`/tasks/${id}`);
    },
    create: async (taskData: {
      project_id: string;
      assigned_to: string;
      title: string;
      description: string;
      priority: string;
      deadline: string;
      dependencies?: string[];
    }): Promise<{ task: Task }> => {
      return request<{ task: Task }>('/tasks', {
        method: 'POST',
        body: JSON.stringify(taskData),
      });
    },
    updateStatus: async (id: string, status: TaskStatus): Promise<{ task: Task }> => {
      return request<{ task: Task }>(`/tasks/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    },
    update: async (id: string, updates: Partial<Task>): Promise<{ task: Task }> => {
      return request<{ task: Task }>(`/tasks/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
    },
    delete: async (id: string): Promise<{ message: string }> => {
      return request<{ message: string }>(`/tasks/${id}`, { method: 'DELETE' });
    },
  },

  // Expense Management Module
  expenses: {
    getAll: async (): Promise<Expense[]> => {
      return request<Expense[]>('/expenses');
    },
    getById: async (id: string): Promise<Expense> => {
      return request<Expense>(`/expenses/${id}`);
    },
    create: async (expenseData: {
      project_id: string;
      amount: number;
      category: string;
      description: string;
      bill_path?: string;
      bill_name?: string;
    }): Promise<{ expense: Expense }> => {
      return request<{ expense: Expense }>('/expenses', {
        method: 'POST',
        body: JSON.stringify(expenseData),
      });
    },
    approveReject: async (id: string, status: 'Approved' | 'Rejected'): Promise<{ expense: Expense }> => {
      return request<{ expense: Expense }>(`/expenses/${id}/approval`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
    },
    delete: async (id: string): Promise<{ message: string }> => {
      return request<{ message: string }>(`/expenses/${id}`, { method: 'DELETE' });
    },
    getReports: async (): Promise<{
      expenses: Expense[];
      totalAmount: number;
      pendingAmount: number;
      approvedAmount: number;
      categorySummaries: Array<{ category: string; amount: number }>;
      projectSummaries: Array<{ projectName: string; amount: number }>;
    }> => {
      return request<{
        expenses: Expense[];
        totalAmount: number;
        pendingAmount: number;
        approvedAmount: number;
        categorySummaries: Array<{ category: string; amount: number }>;
        projectSummaries: Array<{ projectName: string; amount: number }>;
      }>('/expenses/reports');
    },
  },

  // Notification Module
  notifications: {
    getAll: async (): Promise<Notification[]> => {
      return request<Notification[]>('/notifications');
    },
    readAll: async (): Promise<{ message: string }> => {
      return request<{ message: string }>('/notifications/read-all', { method: 'POST' });
    },
    read: async (id: string): Promise<{ message: string }> => {
      return request<{ message: string }>(`/notifications/${id}/read`, { method: 'PATCH' });
    },
  },

  // Summary Metrics Telemetry
  stats: {
    get: async (): Promise<SystemStats> => {
      return request<SystemStats>('/stats');
    },
  },
};

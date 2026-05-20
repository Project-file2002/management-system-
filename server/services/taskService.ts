/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TaskRepository } from '../repositories/taskRepository';
import { ProjectRepository } from '../repositories/projectRepository';
import { NotificationService } from './notificationService';
import { Task, UserRole, TaskStatus, TaskPriority } from '../../src/types';

function hasCircularDependency(taskId: string, dependencies: string[], allTasks: Task[]): boolean {
  const visited = new Set<string>();
  const recStack = new Set<string>();

  const depMap = new Map<string, string[]>();
  for (const t of allTasks) {
    depMap.set(t.task_id, t.dependencies || []);
  }
  depMap.set(taskId, dependencies);

  function dfs(curr: string): boolean {
    if (recStack.has(curr)) return true;
    if (visited.has(curr)) return false;

    visited.add(curr);
    recStack.add(curr);

    const deps = depMap.get(curr) || [];
    for (const d of deps) {
      if (dfs(d)) return true;
    }

    recStack.delete(curr);
    return false;
  }

  return dfs(taskId);
}

export class TaskService {
  public static async getTasksForUser(userId: string, role: UserRole): Promise<Task[]> {
    const allTasks = await TaskRepository.getAll();
    if (role === 'Admin') {
      return allTasks;
    }
    if (role === 'Manager') {
      // Return tasks for projects managed by this Manager
      const managedProjIds = (await ProjectRepository.getAll())
        .filter(p => p.manager_id === userId)
        .map(p => p.project_id);
      return allTasks.filter(t => managedProjIds.includes(t.project_id) || t.assigned_by === userId);
    }
    // Employee: Return tasks assigned to this user
    return allTasks.filter(t => t.assigned_to === userId);
  }

  public static async createTask(taskData: {
    project_id: string;
    assigned_to: string;
    assigned_by: string;
    title: string;
    description: string;
    priority: TaskPriority;
    deadline: string;
    dependencies?: string[];
  }): Promise<Task> {
    const task_id = `task_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const deps = taskData.dependencies || [];

    const task: Task = {
      task_id,
      ...taskData,
      status: 'Todo',
      dependencies: deps,
      created_at: new Date().toISOString(),
    };

    const created = await TaskRepository.create(task);

    // Notify assignee
    const proj = await ProjectRepository.getById(taskData.project_id);
    const pName = proj ? proj.project_name : 'New Project';
    await NotificationService.create(
      taskData.assigned_to,
      `New Task Assigned: "${taskData.title}" under project "${pName}" has been assigned to you.`
    );

    return created;
  }

  public static async updateTaskStatus(taskId: string, status: TaskStatus, userId: string): Promise<Task | null> {
    const task = await TaskRepository.getById(taskId);
    if (!task) return null;

    // Enforce dependency progression check: cannot move beyond 'Todo' if dependency is not 'Done'
    if (status !== 'Todo' && task.dependencies && task.dependencies.length > 0) {
      const allTasks = await TaskRepository.getAll();
      const unmet = task.dependencies.filter(depId => {
        const depTask = allTasks.find(t => t.task_id === depId);
        return !depTask || depTask.status !== 'Done';
      });

      if (unmet.length > 0) {
        const unmetNames = unmet.map(depId => {
          const depTask = allTasks.find(t => t.task_id === depId);
          return depTask ? `"${depTask.title}"` : `ID: ${depId}`;
        }).join(', ');
        throw new Error(`Dependency requirement unmet: Tasks must be finished first: ${unmetNames}`);
      }
    }

    const updated = await TaskRepository.update(taskId, { status });
    if (updated) {
      // Notify the project manager that task status is updated
      const proj = await ProjectRepository.getById(task.project_id);
      if (proj && proj.manager_id && proj.manager_id !== userId) {
        await NotificationService.create(
          proj.manager_id,
          `Task Status Update: "${task.title}" has been updated to "${status}" by ${updated.assigned_to_name}.`
        );
      }
    }
    return updated;
  }

  public static async updateTaskDetails(taskId: string, updates: Partial<Task>): Promise<Task | null> {
    const task = await TaskRepository.getById(taskId);
    if (!task) return null;

    if (updates.dependencies) {
      if (updates.dependencies.includes(taskId)) {
        throw new Error('A task cannot depend on itself.');
      }
      const allTasks = await TaskRepository.getAll();
      if (hasCircularDependency(taskId, updates.dependencies, allTasks)) {
        throw new Error('Circular dependency detected! Tasks cannot depend on each other cyclically.');
      }
    }

    return TaskRepository.update(taskId, updates);
  }

  public static async deleteTask(taskId: string): Promise<boolean> {
    return TaskRepository.delete(taskId);
  }
}

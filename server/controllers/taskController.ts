/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { TaskService } from '../services/taskService';
import { TaskRepository } from '../repositories/taskRepository';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { TaskPriority, TaskStatus } from '../../src/types';

export class TaskController {
  public static async getTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Session unavailable.' });
        return;
      }
      const tasks = await TaskService.getTasksForUser(req.user.userId, req.user.role);
      res.status(200).json(tasks);
    } catch {
      res.status(500).json({ error: 'Failed mapping task register.' });
    }
  }

  public static async getTaskById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const task = await TaskRepository.getById(id);
      if (!task) {
        res.status(404).json({ error: 'Task not found.' });
        return;
      }
      res.status(200).json(task);
    } catch {
      res.status(500).json({ error: 'Failed searching task entry.' });
    }
  }

  public static async createTask(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized system user.' });
        return;
      }

      const { project_id, assigned_to, title, description, priority, deadline, dependencies } = req.body;

      if (!project_id || !assigned_to || !title || !priority || !deadline) {
        res.status(400).json({ error: 'All primary fields (project_id, assigned_to, title, priority, deadline) are required.' });
        return;
      }

      const task = await TaskService.createTask({
        project_id,
        assigned_to,
        assigned_by: req.user.userId,
        title: title.trim(),
        description: description || '',
        priority: priority as TaskPriority,
        deadline,
        dependencies: dependencies || [],
      });

      res.status(201).json({
        message: 'Task assigned successfully.',
        task,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Failed checking in new task allocation.' });
    }
  }

  public static async updateTaskStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Session expired.' });
        return;
      }
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        res.status(400).json({ error: 'Status is required.' });
        return;
      }

      const updated = await TaskService.updateTaskStatus(id, status as TaskStatus, req.user.userId);
      if (!updated) {
        res.status(404).json({ error: 'Task index missing.' });
        return;
      }

      res.status(200).json({
        message: 'Task progress updated.',
        task: updated,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Could not sync task status.' });
    }
  }

  public static async updateTaskDetails(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updated = await TaskService.updateTaskDetails(id, req.body);
      if (!updated) {
        res.status(404).json({ error: 'Task to update was not indexed.' });
        return;
      }

      res.status(200).json({
        message: 'Task parameters corrected successfully.',
        task: updated,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message || 'Error editing task entries.' });
    }
  }

  public static async deleteTask(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const success = await TaskService.deleteTask(id);
      if (!success) {
        res.status(404).json({ error: 'Task entry not matching database indices.' });
        return;
      }

      res.status(200).json({ message: 'Task allocation erased successfully.' });
    } catch {
      res.status(500).json({ error: 'Database process error deletion.' });
    }
  }
}

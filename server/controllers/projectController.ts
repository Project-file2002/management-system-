/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { ProjectService } from '../services/projectService';
import { ProjectRepository } from '../repositories/projectRepository';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { Project } from '../../src/types';

export class ProjectController {
  public static async getProjects(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Session expired' });
        return;
      }
      const projects = await ProjectService.getProjectsForUser(req.user.userId, req.user.role);
      res.status(200).json(projects);
    } catch {
      res.status(500).json({ error: 'Failed fetching projects ledger.' });
    }
  }

  public static async getProjectById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const project = await ProjectRepository.getById(id);
      if (!project) {
        res.status(404).json({ error: 'Project record not found.' });
        return;
      }
      res.status(200).json(project);
    } catch {
      res.status(500).json({ error: 'Failed searching project record.' });
    }
  }

  public static async createProject(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { project_name, description, start_date, end_date, manager_id, status } = req.body;

      if (!project_name || !start_date || !end_date || !manager_id) {
        res.status(400).json({ error: 'Fields project_name, start_date, end_date, and manager_id are required.' });
        return;
      }

      const newProj = await ProjectService.createProject({
        project_name: project_name.trim(),
        description: description || '',
        start_date,
        end_date,
        manager_id,
        status: status || 'NotStarted',
      });

      res.status(201).json({
        message: 'Project records initialized.',
        project: newProj,
      });
    } catch {
      res.status(500).json({ error: 'Project register creation failed.' });
    }
  }

  public static async updateProject(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updated = await ProjectService.updateProject(id, req.body);
      if (!updated) {
        res.status(404).json({ error: 'Project record not indexed.' });
        return;
      }
      res.status(200).json({
        message: 'Project modifications updated.',
        project: updated,
      });
    } catch {
      res.status(500).json({ error: 'Failed syncing project metadata.' });
    }
  }

  public static async deleteProject(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const success = await ProjectService.deleteProject(id);
      if (!success) {
        res.status(404).json({ error: 'Project not matching existing parameters.' });
        return;
      }
      res.status(200).json({ message: 'Project and child relational bindings deleted.' });
    } catch {
      res.status(500).json({ error: 'Error processing deletion.' });
    }
  }

  // Members mapping
  public static async getProjectMembers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const members = await ProjectService.getMembers(id);
      res.status(200).json(members);
    } catch {
      res.status(500).json({ error: 'Relational mapping search failed.' });
    }
  }

  public static async assignProjectMembers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { userIds } = req.body; // array of userIds
      if (!userIds || !Array.isArray(userIds)) {
        res.status(400).json({ error: 'userIds array parameter is required.' });
        return;
      }

      await ProjectService.assignMembers(id, userIds);
      const updatedMembers = await ProjectService.getMembers(id);
      res.status(200).json({
        message: 'Assigned personnel list synced.',
        members: updatedMembers,
      });
    } catch {
      res.status(500).json({ error: 'Database personnel syncing error.' });
    }
  }
}

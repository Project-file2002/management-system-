/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ProjectRepository } from '../repositories/projectRepository';
import { Project, ProjectMember, UserRole } from '../../src/types';

export class ProjectService {
  public static async getProjectsForUser(userId: string, role: UserRole): Promise<Project[]> {
    const allProjects = await ProjectRepository.getAll();
    if (role === 'Admin') {
      return allProjects;
    }
    if (role === 'Manager') {
      // Return projects managed by this user
      return allProjects.filter(p => p.manager_id === userId);
    }
    // Employee: Return projects where the employee is a team member
    const memberLists = await Promise.all(allProjects.map(p => ProjectRepository.getMembers(p.project_id)));
    return allProjects.filter((p, idx) => memberLists[idx].some(m => m.user_id === userId));
  }

  public static async createProject(projData: Omit<Project, 'project_id'>): Promise<Project> {
    const project_id = `proj_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const project: Project = {
      project_id,
      ...projData,
    };
    await ProjectRepository.create(project);
    
    // Automatically add manager to project members
    await ProjectRepository.addMember({
      id: `mem_mgr_${Date.now()}`,
      project_id,
      user_id: projData.manager_id
    });

    return project;
  }

  public static async updateProject(projectId: string, updates: Partial<Project>): Promise<Project | null> {
    return ProjectRepository.update(projectId, updates);
  }

  public static async deleteProject(projectId: string): Promise<boolean> {
    return ProjectRepository.delete(projectId);
  }

  public static async getMembers(projectId: string): Promise<ProjectMember[]> {
    return ProjectRepository.getMembers(projectId);
  }

  public static async assignMembers(projectId: string, userIds: string[]) {
    await ProjectRepository.setMembers(projectId, userIds);
  }
}

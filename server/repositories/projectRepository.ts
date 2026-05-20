/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Project, ProjectMember } from '../../src/types';
import { getSqlPool, sql } from '../db/sqlServer';

export class ProjectRepository {
  public static async getAll(): Promise<Project[]> {
    const pool = await getSqlPool();
    const res = await pool.request().query(`
      SELECT
        p.project_id,
        p.project_name,
        p.description,
        p.start_date,
        p.end_date,
        p.status,
        p.manager_id,
        u.name as manager_name
      FROM dbo.projects p
      LEFT JOIN dbo.users u ON u.user_id = p.manager_id
      ORDER BY p.start_date DESC, p.project_name ASC
    `);
    return res.recordset.map(r => ({
      project_id: r.project_id,
      project_name: r.project_name,
      description: r.description,
      start_date: new Date(r.start_date).toISOString().slice(0, 10),
      end_date: new Date(r.end_date).toISOString().slice(0, 10),
      status: r.status,
      manager_id: r.manager_id,
      manager_name: r.manager_name ?? 'Unknown Manager',
    })) as Project[];
  }

  public static async getById(projectId: string): Promise<Project | undefined> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('project_id', sql.NVarChar(50), projectId)
      .query(`
        SELECT TOP 1
          p.project_id,
          p.project_name,
          p.description,
          p.start_date,
          p.end_date,
          p.status,
          p.manager_id,
          u.name as manager_name
        FROM dbo.projects p
        LEFT JOIN dbo.users u ON u.user_id = p.manager_id
        WHERE p.project_id = @project_id
      `);
    const r = res.recordset[0];
    if (!r) return undefined;
    return {
      project_id: r.project_id,
      project_name: r.project_name,
      description: r.description,
      start_date: new Date(r.start_date).toISOString().slice(0, 10),
      end_date: new Date(r.end_date).toISOString().slice(0, 10),
      status: r.status,
      manager_id: r.manager_id,
      manager_name: r.manager_name ?? 'Unknown Manager',
    } as Project;
  }

  public static async create(project: Project): Promise<Project> {
    const pool = await getSqlPool();
    await pool
      .request()
      .input('project_id', sql.NVarChar(50), project.project_id)
      .input('project_name', sql.NVarChar(200), project.project_name)
      .input('description', sql.NVarChar(sql.MAX), project.description)
      .input('start_date', sql.Date, new Date(project.start_date))
      .input('end_date', sql.Date, new Date(project.end_date))
      .input('status', sql.NVarChar(20), project.status)
      .input('manager_id', sql.NVarChar(50), project.manager_id)
      .query(`
        INSERT INTO dbo.projects (project_id, project_name, description, start_date, end_date, status, manager_id)
        VALUES (@project_id, @project_name, @description, @start_date, @end_date, @status, @manager_id)
      `);
    return project;
  }

  public static async update(projectId: string, updates: Partial<Project>): Promise<Project | null> {
    const existing = await this.getById(projectId);
    if (!existing) return null;
    const merged: Project = { ...existing, ...updates } as Project;

    const pool = await getSqlPool();
    await pool
      .request()
      .input('project_id', sql.NVarChar(50), projectId)
      .input('project_name', sql.NVarChar(200), merged.project_name)
      .input('description', sql.NVarChar(sql.MAX), merged.description)
      .input('start_date', sql.Date, new Date(merged.start_date))
      .input('end_date', sql.Date, new Date(merged.end_date))
      .input('status', sql.NVarChar(20), merged.status)
      .input('manager_id', sql.NVarChar(50), merged.manager_id)
      .query(`
        UPDATE dbo.projects
        SET project_name = @project_name,
            description = @description,
            start_date = @start_date,
            end_date = @end_date,
            status = @status,
            manager_id = @manager_id
        WHERE project_id = @project_id
      `);
    return merged;
  }

  public static async delete(projectId: string): Promise<boolean> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('project_id', sql.NVarChar(50), projectId)
      .query(`DELETE FROM dbo.projects WHERE project_id = @project_id; SELECT @@ROWCOUNT as affected;`);
    const affected = res.recordset?.[0]?.affected ?? 0;
    return affected > 0;
  }

  // Members Management
  public static async getMembers(projectId: string): Promise<ProjectMember[]> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('project_id', sql.NVarChar(50), projectId)
      .query(`
        SELECT
          pm.id,
          pm.project_id,
          pm.user_id,
          u.name as user_name,
          u.email as user_email,
          u.role as role
        FROM dbo.project_members pm
        LEFT JOIN dbo.users u ON u.user_id = pm.user_id
        WHERE pm.project_id = @project_id
        ORDER BY u.name ASC
      `);
    return res.recordset.map(r => ({
      id: r.id,
      project_id: r.project_id,
      user_id: r.user_id,
      user_name: r.user_name ?? 'Unknown Employee',
      user_email: r.user_email ?? '',
      role: r.role ?? 'Employee',
    })) as ProjectMember[];
  }

  public static async addMember(member: ProjectMember): Promise<ProjectMember> {
    const pool = await getSqlPool();
    // prevent duplicates
    const existing = await pool
      .request()
      .input('project_id', sql.NVarChar(50), member.project_id)
      .input('user_id', sql.NVarChar(50), member.user_id)
      .query(`
        SELECT TOP 1 id, project_id, user_id
        FROM dbo.project_members
        WHERE project_id = @project_id AND user_id = @user_id
      `);
    if (existing.recordset[0]) {
      return {
        id: existing.recordset[0].id,
        project_id: existing.recordset[0].project_id,
        user_id: existing.recordset[0].user_id,
      } as ProjectMember;
    }

    await pool
      .request()
      .input('id', sql.NVarChar(80), member.id)
      .input('project_id', sql.NVarChar(50), member.project_id)
      .input('user_id', sql.NVarChar(50), member.user_id)
      .query(`
        INSERT INTO dbo.project_members (id, project_id, user_id)
        VALUES (@id, @project_id, @user_id)
      `);
    return member;
  }

  public static async setMembers(projectId: string, userIds: string[]) {
    const pool = await getSqlPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      await new sql.Request(tx)
        .input('project_id', sql.NVarChar(50), projectId)
        .query(`DELETE FROM dbo.project_members WHERE project_id = @project_id`);

      for (const uid of userIds) {
        await new sql.Request(tx)
          .input('id', sql.NVarChar(80), `mem_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`)
          .input('project_id', sql.NVarChar(50), projectId)
          .input('user_id', sql.NVarChar(50), uid)
          .query(`INSERT INTO dbo.project_members (id, project_id, user_id) VALUES (@id, @project_id, @user_id)`);
      }
      await tx.commit();
    } catch (e) {
      await tx.rollback();
      throw e;
    }
  }

  public static async removeMember(projectId: string, userId: string): Promise<boolean> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('project_id', sql.NVarChar(50), projectId)
      .input('user_id', sql.NVarChar(50), userId)
      .query(`
        DELETE FROM dbo.project_members
        WHERE project_id = @project_id AND user_id = @user_id;
        SELECT @@ROWCOUNT as affected;
      `);
    const affected = res.recordset?.[0]?.affected ?? 0;
    return affected > 0;
  }
}

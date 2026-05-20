/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Task } from '../../src/types';
import { getSqlPool, sql } from '../db/sqlServer';

export class TaskRepository {
  public static async getAll(): Promise<Task[]> {
    const pool = await getSqlPool();
    const tasksRes = await pool.request().query(`
      SELECT
        t.task_id,
        t.project_id,
        p.project_name,
        t.assigned_to,
        u_to.name as assigned_to_name,
        t.assigned_by,
        u_by.name as assigned_by_name,
        t.title,
        t.description,
        t.priority,
        t.status,
        t.deadline,
        t.created_at
      FROM dbo.tasks t
      LEFT JOIN dbo.projects p ON p.project_id = t.project_id
      LEFT JOIN dbo.users u_to ON u_to.user_id = t.assigned_to
      LEFT JOIN dbo.users u_by ON u_by.user_id = t.assigned_by
      ORDER BY t.created_at DESC
    `);

    const depsRes = await pool.request().query(`
      SELECT task_id, depends_on_task_id
      FROM dbo.task_dependencies
    `);

    const depMap = new Map<string, string[]>();
    for (const r of depsRes.recordset) {
      const arr = depMap.get(r.task_id) || [];
      arr.push(r.depends_on_task_id);
      depMap.set(r.task_id, arr);
    }

    return tasksRes.recordset.map(r => ({
      task_id: r.task_id,
      project_id: r.project_id,
      project_name: r.project_name ?? 'Unknown Project',
      assigned_to: r.assigned_to,
      assigned_to_name: r.assigned_to_name ?? 'Unassigned',
      assigned_by: r.assigned_by,
      assigned_by_name: r.assigned_by_name ?? 'System',
      title: r.title,
      description: r.description,
      priority: r.priority,
      status: r.status,
      deadline: new Date(r.deadline).toISOString().slice(0, 10),
      created_at: new Date(r.created_at).toISOString(),
      dependencies: depMap.get(r.task_id) || [],
    })) as Task[];
  }

  public static async getById(taskId: string): Promise<Task | undefined> {
    const all = await this.getAll();
    return all.find(t => t.task_id === taskId);
  }

  public static async getByAssignee(userId: string): Promise<Task[]> {
    const all = await this.getAll();
    return all.filter(t => t.assigned_to === userId);
  }

  public static async getByProject(projectId: string): Promise<Task[]> {
    const all = await this.getAll();
    return all.filter(t => t.project_id === projectId);
  }

  public static async create(task: Task): Promise<Task> {
    const pool = await getSqlPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      await new sql.Request(tx)
        .input('task_id', sql.NVarChar(80), task.task_id)
        .input('project_id', sql.NVarChar(50), task.project_id)
        .input('assigned_to', sql.NVarChar(50), task.assigned_to)
        .input('assigned_by', sql.NVarChar(50), task.assigned_by)
        .input('title', sql.NVarChar(250), task.title)
        .input('description', sql.NVarChar(sql.MAX), task.description)
        .input('priority', sql.NVarChar(20), task.priority)
        .input('status', sql.NVarChar(20), task.status)
        .input('deadline', sql.Date, new Date(task.deadline))
        .input('created_at', sql.DateTime2(3), new Date(task.created_at))
        .query(`
          INSERT INTO dbo.tasks
            (task_id, project_id, assigned_to, assigned_by, title, description, priority, status, deadline, created_at)
          VALUES
            (@task_id, @project_id, @assigned_to, @assigned_by, @title, @description, @priority, @status, @deadline, @created_at)
        `);

      for (const dep of task.dependencies || []) {
        await new sql.Request(tx)
          .input('task_id', sql.NVarChar(80), task.task_id)
          .input('depends_on_task_id', sql.NVarChar(80), dep)
          .query(`
            INSERT INTO dbo.task_dependencies (task_id, depends_on_task_id)
            VALUES (@task_id, @depends_on_task_id)
          `);
      }

      await tx.commit();
      return await this.getById(task.task_id) as Task;
    } catch (e) {
      await tx.rollback();
      throw e;
    }
  }

  public static async update(taskId: string, updates: Partial<Task>): Promise<Task | null> {
    const existing = await this.getById(taskId);
    if (!existing) return null;
    const merged: Task = { ...existing, ...updates } as Task;

    const pool = await getSqlPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();
    try {
      await new sql.Request(tx)
        .input('task_id', sql.NVarChar(80), taskId)
        .input('project_id', sql.NVarChar(50), merged.project_id)
        .input('assigned_to', sql.NVarChar(50), merged.assigned_to)
        .input('assigned_by', sql.NVarChar(50), merged.assigned_by)
        .input('title', sql.NVarChar(250), merged.title)
        .input('description', sql.NVarChar(sql.MAX), merged.description)
        .input('priority', sql.NVarChar(20), merged.priority)
        .input('status', sql.NVarChar(20), merged.status)
        .input('deadline', sql.Date, new Date(merged.deadline))
        .query(`
          UPDATE dbo.tasks
          SET project_id = @project_id,
              assigned_to = @assigned_to,
              assigned_by = @assigned_by,
              title = @title,
              description = @description,
              priority = @priority,
              status = @status,
              deadline = @deadline
          WHERE task_id = @task_id
        `);

      if (updates.dependencies) {
        await new sql.Request(tx)
          .input('task_id', sql.NVarChar(80), taskId)
          .query(`DELETE FROM dbo.task_dependencies WHERE task_id = @task_id`);
        for (const dep of updates.dependencies) {
          await new sql.Request(tx)
            .input('task_id', sql.NVarChar(80), taskId)
            .input('depends_on_task_id', sql.NVarChar(80), dep)
            .query(`
              INSERT INTO dbo.task_dependencies (task_id, depends_on_task_id)
              VALUES (@task_id, @depends_on_task_id)
            `);
        }
      }

      await tx.commit();
      return await this.getById(taskId) || null;
    } catch (e) {
      await tx.rollback();
      throw e;
    }
  }

  public static async delete(taskId: string): Promise<boolean> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('task_id', sql.NVarChar(80), taskId)
      .query(`DELETE FROM dbo.tasks WHERE task_id = @task_id; SELECT @@ROWCOUNT as affected;`);
    const affected = res.recordset?.[0]?.affected ?? 0;
    return affected > 0;
  }
}

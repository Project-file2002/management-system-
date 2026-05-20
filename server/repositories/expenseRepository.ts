/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Expense } from '../../src/types';
import { getSqlPool, sql } from '../db/sqlServer';

export class ExpenseRepository {
  public static async getAll(): Promise<Expense[]> {
    const pool = await getSqlPool();
    const res = await pool.request().query(`
      SELECT
        e.expense_id,
        e.user_id,
        u.name as user_name,
        e.project_id,
        p.project_name,
        e.amount,
        e.category,
        e.description,
        e.bill_path,
        e.bill_name,
        e.status,
        e.submitted_at,
        e.approved_by,
        u2.name as approved_by_name
      FROM dbo.expenses e
      LEFT JOIN dbo.users u ON u.user_id = e.user_id
      LEFT JOIN dbo.projects p ON p.project_id = e.project_id
      LEFT JOIN dbo.users u2 ON u2.user_id = e.approved_by
      ORDER BY e.submitted_at DESC
    `);

    return res.recordset.map(r => ({
      expense_id: r.expense_id,
      user_id: r.user_id,
      user_name: r.user_name ?? 'Unknown Employee',
      project_id: r.project_id,
      project_name: r.project_name ?? 'Unknown Project',
      amount: Number(r.amount),
      category: r.category,
      description: r.description,
      bill_path: r.bill_path ?? undefined,
      bill_name: r.bill_name ?? undefined,
      status: r.status,
      submitted_at: new Date(r.submitted_at).toISOString(),
      approved_by: r.approved_by ?? undefined,
      approved_by_name: r.approved_by_name ?? undefined,
    })) as Expense[];
  }

  public static async getById(expenseId: string): Promise<Expense | undefined> {
    const all = await this.getAll();
    return all.find(e => e.expense_id === expenseId);
  }

  public static async getByUser(userId: string): Promise<Expense[]> {
    const all = await this.getAll();
    return all.filter(e => e.user_id === userId);
  }

  public static async create(expense: Expense): Promise<Expense> {
    const pool = await getSqlPool();
    await pool
      .request()
      .input('expense_id', sql.NVarChar(80), expense.expense_id)
      .input('user_id', sql.NVarChar(50), expense.user_id)
      .input('project_id', sql.NVarChar(50), expense.project_id)
      .input('amount', sql.Decimal(18, 2), expense.amount)
      .input('category', sql.NVarChar(200), expense.category)
      .input('description', sql.NVarChar(sql.MAX), expense.description)
      .input('bill_path', sql.NVarChar(2048), expense.bill_path ?? null)
      .input('bill_name', sql.NVarChar(512), expense.bill_name ?? null)
      .input('status', sql.NVarChar(20), expense.status)
      .input('submitted_at', sql.DateTime2(3), new Date(expense.submitted_at))
      .input('approved_by', sql.NVarChar(50), expense.approved_by ?? null)
      .query(`
        INSERT INTO dbo.expenses
          (expense_id, user_id, project_id, amount, category, description, bill_path, bill_name, status, submitted_at, approved_by)
        VALUES
          (@expense_id, @user_id, @project_id, @amount, @category, @description, @bill_path, @bill_name, @status, @submitted_at, @approved_by)
      `);
    return (await this.getById(expense.expense_id)) as Expense;
  }

  public static async update(expenseId: string, updates: Partial<Expense>): Promise<Expense | null> {
    const existing = await this.getById(expenseId);
    if (!existing) return null;
    const merged: Expense = { ...existing, ...updates } as Expense;

    const pool = await getSqlPool();
    await pool
      .request()
      .input('expense_id', sql.NVarChar(80), expenseId)
      .input('user_id', sql.NVarChar(50), merged.user_id)
      .input('project_id', sql.NVarChar(50), merged.project_id)
      .input('amount', sql.Decimal(18, 2), merged.amount)
      .input('category', sql.NVarChar(200), merged.category)
      .input('description', sql.NVarChar(sql.MAX), merged.description)
      .input('bill_path', sql.NVarChar(2048), merged.bill_path ?? null)
      .input('bill_name', sql.NVarChar(512), merged.bill_name ?? null)
      .input('status', sql.NVarChar(20), merged.status)
      .input('submitted_at', sql.DateTime2(3), new Date(merged.submitted_at))
      .input('approved_by', sql.NVarChar(50), merged.approved_by ?? null)
      .query(`
        UPDATE dbo.expenses
        SET user_id = @user_id,
            project_id = @project_id,
            amount = @amount,
            category = @category,
            description = @description,
            bill_path = @bill_path,
            bill_name = @bill_name,
            status = @status,
            submitted_at = @submitted_at,
            approved_by = @approved_by
        WHERE expense_id = @expense_id
      `);

    return await this.getById(expenseId) as Expense;
  }

  public static async delete(expenseId: string): Promise<boolean> {
    const pool = await getSqlPool();
    const res = await pool
      .request()
      .input('expense_id', sql.NVarChar(80), expenseId)
      .query(`DELETE FROM dbo.expenses WHERE expense_id = @expense_id; SELECT @@ROWCOUNT as affected;`);
    const affected = res.recordset?.[0]?.affected ?? 0;
    return affected > 0;
  }
}

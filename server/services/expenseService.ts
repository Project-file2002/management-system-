/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExpenseRepository } from '../repositories/expenseRepository';
import { ProjectRepository } from '../repositories/projectRepository';
import { NotificationService } from './notificationService';
import { Expense, UserRole, ExpenseStatus } from '../../src/types';

export class ExpenseService {
  public static async getExpensesForUser(userId: string, role: UserRole): Promise<Expense[]> {
    const allExpenses = await ExpenseRepository.getAll();
    if (role === 'Admin') {
      return allExpenses;
    }
    if (role === 'Manager') {
      // Return expenses for projects managed by this manager OR approved/disbursed by them
      const managedProjIds = (await ProjectRepository.getAll())
        .filter(p => p.manager_id === userId)
        .map(p => p.project_id);
      return allExpenses.filter(e => managedProjIds.includes(e.project_id) || e.approved_by === userId);
    }
    // Employee: Return their own expenses
    return allExpenses.filter(e => e.user_id === userId);
  }

  public static async createExpense(expenseData: {
    user_id: string;
    project_id: string;
    amount: number;
    category: string;
    description: string;
    bill_path?: string;
    bill_name?: string;
  }): Promise<Expense> {
    const expense_id = `exp_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    const expense: Expense = {
      expense_id,
      ...expenseData,
      status: 'Pending',
      submitted_at: new Date().toISOString(),
    };

    const created = await ExpenseRepository.create(expense);

    // Notify the Project Manager
    const proj = await ProjectRepository.getById(expenseData.project_id);
    if (proj && proj.manager_id) {
      const pmId = proj.manager_id;
      await NotificationService.create(
        pmId,
        `New Expense Submitted: An expense of $${expenseData.amount.toFixed(2)} for category "${expenseData.category}" on project "${proj.project_name}" requires your approval.`
      );
    }

    return created;
  }

  public static async approveRejectExpense(
    expenseId: string,
    status: 'Approved' | 'Rejected',
    managerId: string
  ): Promise<Expense | null> {
    const expense = await ExpenseRepository.getById(expenseId);
    if (!expense) return null;

    const updated = await ExpenseRepository.update(expenseId, {
      status,
      approved_by: status === 'Approved' ? managerId : undefined,
    });

    if (updated) {
      // Notify the Employee
      await NotificationService.create(
        expense.user_id,
        `Expense Update: Your expense submission of $${expense.amount.toFixed(2)} has been ${status.toLowerCase()}${status === 'Approved' ? ' by your Manager' : ''}.`
      );
    }

    return updated;
  }

  public static async deleteExpense(expenseId: string): Promise<boolean> {
    return ExpenseRepository.delete(expenseId);
  }

  // Reports Generation for Admin & Manager
  public static async getReportData(userId: string, role: UserRole) {
    const expenses = await this.getExpensesForUser(userId, role);
    const categoryTotals: Record<string, number> = {};
    const projectTotals: Record<string, number> = {};
    let totalAmount = 0;
    let pendingAmount = 0;
    let approvedAmount = 0;

    expenses.forEach(e => {
      totalAmount += e.amount;
      if (e.status === 'Pending') pendingAmount += e.amount;
      if (e.status === 'Approved') approvedAmount += e.amount;

      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
      
      const pName = e.project_name || 'Unassigned Project';
      projectTotals[pName] = (projectTotals[pName] || 0) + e.amount;
    });

    return {
      expenses,
      totalAmount,
      pendingAmount,
      approvedAmount,
      categorySummaries: Object.keys(categoryTotals).map(cat => ({
        category: cat,
        amount: categoryTotals[cat],
      })),
      projectSummaries: Object.keys(projectTotals).map(proj => ({
        projectName: proj,
        amount: projectTotals[proj],
      })),
    };
  }
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { ExpenseService } from '../services/expenseService';
import { ExpenseRepository } from '../repositories/expenseRepository';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';
import { ExpenseStatus } from '../../src/types';

export class ExpenseController {
  public static async getExpenses(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Session expired' });
        return;
      }
      const expenses = await ExpenseService.getExpensesForUser(req.user.userId, req.user.role);
      res.status(200).json(expenses);
    } catch {
      res.status(500).json({ error: 'Failed accessing expenses data nodes.' });
    }
  }

  public static async getExpenseById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const expense = await ExpenseRepository.getById(id);
      if (!expense) {
        res.status(404).json({ error: 'Expense item not found.' });
        return;
      }
      res.status(200).json(expense);
    } catch {
      res.status(500).json({ error: 'Failed returning expense index.' });
    }
  }

  public static async createExpense(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Authentication missing.' });
        return;
      }

      const { project_id, amount, category, description, bill_path, bill_name } = req.body;

      if (!project_id || amount === undefined || !category) {
        res.status(400).json({ error: 'Fields project_id, amount, and category are required.' });
        return;
      }

      const parsedAmount = parseFloat(amount);
      if (isNaN(parsedAmount) || parsedAmount <= 0) {
        res.status(400).json({ error: 'Expense amount must be a positive numeric value.' });
        return;
      }

      const created = await ExpenseService.createExpense({
        user_id: req.user.userId,
        project_id,
        amount: parsedAmount,
        category: category.trim(),
        description: description || '',
        bill_path: bill_path || 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=600&auto=format&fit=crop', // Beautiful default financial receipt graphic placeholder
        bill_name: bill_name || 'receipt.png',
      });

      res.status(201).json({
        message: 'Expense submission saved.',
        expense: created,
      });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Could not record expense ledger entries.' });
    }
  }

  public static async approveRejectExpense(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Session unavailable.' });
        return;
      }
      const { id } = req.params;
      const { status } = req.body; // Approved or Rejected

      if (!status || (status !== 'Approved' && status !== 'Rejected')) {
        res.status(400).json({ error: 'A valid status input (Approved/Rejected) is required.' });
        return;
      }

      const updated = await ExpenseService.approveRejectExpense(id, status as 'Approved' | 'Rejected', req.user.userId);
      if (!updated) {
        res.status(404).json({ error: 'Expense entry could not be found.' });
        return;
      }

      res.status(200).json({
        message: `Expense state successfully updated to ${status}.`,
        expense: updated,
      });
    } catch {
      res.status(500).json({ error: 'Audit write failed for status update.' });
    }
  }

  public static async deleteExpense(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const success = await ExpenseService.deleteExpense(id);
      if (!success) {
        res.status(404).json({ error: 'Expense record missing.' });
        return;
      }

      res.status(200).json({ message: 'Expense record clean delete completed.' });
    } catch {
      res.status(500).json({ error: 'Failed erasing from records.' });
    }
  }

  // Reports Endpoint for Admins & Managers
  public static async getReports(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Session index missing.' });
        return;
      }

      const reportData = await ExpenseService.getReportData(req.user.userId, req.user.role);
      res.status(200).json(reportData);
    } catch {
      res.status(500).json({ error: 'Failed constructing system metrics aggregation.' });
    }
  }
}

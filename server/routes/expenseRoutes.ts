/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { ExpenseController } from '../controllers/expenseController';
import { verifyTokenMiddleware, requireRole } from '../middlewares/authMiddleware';

const router = Router();

router.use(verifyTokenMiddleware);

// Get matching expenses based on active user context
router.get('/', ExpenseController.getExpenses);

// Reports summary statistics (Restricted to Admin & Manager)
router.get('/reports', requireRole(['Admin', 'Manager']), ExpenseController.getReports);

router.get('/:id', ExpenseController.getExpenseById);

// Add Expenses is mostly for Employees, but let's allow general authenticated user logging
router.post('/', requireRole(['Employee', 'Admin', 'Manager']), ExpenseController.createExpense);

// Status Approval (Change Pending to Approved/Rejected) - restricted to Managers & Admins
router.patch('/:id/approval', requireRole(['Admin', 'Manager']), ExpenseController.approveRejectExpense);

// Delete record (Restricted to Administrators/Planners)
router.delete('/:id', requireRole(['Admin', 'Manager']), ExpenseController.deleteExpense);

export default router;

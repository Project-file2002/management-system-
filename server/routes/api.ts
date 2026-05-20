/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Response, Request } from 'express';
import authRoutes from './authRoutes';
import userRoutes from './userRoutes';
import projectRoutes from './projectRoutes';
import taskRoutes from './taskRoutes';
import expenseRoutes from './expenseRoutes';
import { verifyTokenMiddleware, AuthenticatedRequest } from '../middlewares/authMiddleware';
import { NotificationService } from '../services/notificationService';
import { UserRepository } from '../repositories/userRepository';
import { ProjectRepository } from '../repositories/projectRepository';
import { TaskRepository } from '../repositories/taskRepository';
import { ExpenseRepository } from '../repositories/expenseRepository';
import { getSqlPool, sql } from '../db/sqlServer';

const apiRouter = Router();

// Sub-router bindings
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/projects', projectRoutes);
apiRouter.use('/tasks', taskRoutes);
apiRouter.use('/expenses', expenseRoutes);

// Health check endpoint for database connection
apiRouter.get('/health/db', async (req: Request, res: Response) => {
  try {
    const pool = await getSqlPool();
    const result = await pool.request().query('SELECT 1 AS status');
    res.status(200).json({ 
      status: 'healthy', 
      database: 'connected',
      queryResult: result.recordset[0] 
    });
  } catch (error) {
    console.error('[DB HEALTH CHECK ERROR]:', error);
    res.status(503).json({ 
      status: 'unhealthy', 
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Unknown error' 
    });
  }
});

// Shared authenticated endpoints (Notifications)
apiRouter.get('/notifications', verifyTokenMiddleware, (req: AuthenticatedRequest, res: Response) => {
  (async () => {
    try {
    if (!req.user) {
      res.status(401).json({ error: 'Session invalid' });
      return;
    }
    const notifs = await NotificationService.getNotificationsForUser(req.user.userId);
    res.status(200).json(notifs);
    } catch {
    res.status(500).json({ error: 'Failed retrieving live notifications.' });
    }
  })();
});

apiRouter.post('/notifications/read-all', verifyTokenMiddleware, (req: AuthenticatedRequest, res: Response) => {
  (async () => {
    try {
    if (!req.user) {
      res.status(401).json({ error: 'Session invalid' });
      return;
    }
    await NotificationService.markAllAsRead(req.user.userId);
    res.status(200).json({ message: 'All notifications marked read.' });
    } catch {
    res.status(500).json({ error: 'Failed reading notifications.' });
    }
  })();
});

apiRouter.patch('/notifications/:id/read', verifyTokenMiddleware, (req: AuthenticatedRequest, res: Response) => {
  (async () => {
    try {
    const { id } = req.params;
    const success = await NotificationService.markAsRead(id);
    if (!success) {
      res.status(404).json({ error: 'Notification entry not found.' });
      return;
    }
    res.status(200).json({ message: 'Notification marked read.' });
    } catch {
    res.status(500).json({ error: 'Failed logging read event.' });
    }
  })();
});

// Telemetry & metrics stats aggregates endpoint (usable by Admin & Manager dashboard layouts)
apiRouter.get('/stats', verifyTokenMiddleware, (req: AuthenticatedRequest, res: Response) => {
  (async () => {
    try {
    const usersCount = (await UserRepository.getAll()).length;
    const projectsCount = (await ProjectRepository.getAll()).length;
    const tasksCount = (await TaskRepository.getAll()).length;
    
    const expenses = await ExpenseRepository.getAll();
    let pendingAmount = 0;
    let approvedAmount = 0;

    expenses.forEach(e => {
      if (e.status === 'Pending') pendingAmount += e.amount;
      else if (e.status === 'Approved') approvedAmount += e.amount;
    });

    res.status(200).json({
      totalUsers: usersCount,
      totalProjects: projectsCount,
      totalTasks: tasksCount,
      totalExpenses: expenses.length,
      pendingExpensesAmount: pendingAmount,
      approvedExpensesAmount: approvedAmount,
    });
    } catch {
    res.status(500).json({ error: 'Failed compiling statistics.' });
    }
  })();
});

export default apiRouter;

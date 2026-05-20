/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { verifyTokenMiddleware, requireRole } from '../middlewares/authMiddleware';

const router = Router();

router.use(verifyTokenMiddleware);

router.get('/', TaskController.getTasks);
router.get('/:id', TaskController.getTaskById);

// Create Task is restricted to Managers & Admins
router.post('/', requireRole(['Admin', 'Manager']), TaskController.createTask);

// Update Status is accessible to all active personnel assigned to tasks
router.patch('/:id/status', requireRole(['Admin', 'Manager', 'Employee']), TaskController.updateTaskStatus);

// Edit entire details is limited to project planners (Admins/Managers)
router.put('/:id', requireRole(['Admin', 'Manager']), TaskController.updateTaskDetails);

// Delete index is restricted to planners
router.delete('/:id', requireRole(['Admin', 'Manager']), TaskController.deleteTask);

export default router;

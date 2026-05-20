/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { ProjectController } from '../controllers/projectController';
import { verifyTokenMiddleware, requireRole } from '../middlewares/authMiddleware';

const router = Router();

router.use(verifyTokenMiddleware);

// Get matching project lists based on active user context
router.get('/', ProjectController.getProjects);
router.get('/:id', ProjectController.getProjectById);

// Create Project: Admin only
router.post('/', requireRole(['Admin']), ProjectController.createProject);

// Update/Edit Project: Admin or active Manager
router.put('/:id', requireRole(['Admin', 'Manager']), ProjectController.updateProject);

// Delete Project: Admin only
router.delete('/:id', requireRole(['Admin']), ProjectController.deleteProject);

// Team Member configuration
router.get('/:id/members', requireRole(['Admin', 'Manager']), ProjectController.getProjectMembers);
router.post('/:id/members', requireRole(['Admin', 'Manager']), ProjectController.assignProjectMembers);

export default router;

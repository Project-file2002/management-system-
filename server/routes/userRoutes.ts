/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { verifyTokenMiddleware, requireRole } from '../middlewares/authMiddleware';

const router = Router();

// Express user configuration routes are strictly restricted to Administrators
router.use(verifyTokenMiddleware);
router.use(requireRole(['Admin']));

router.get('/', UserController.getAllUsers);
router.post('/', UserController.createUser);
router.put('/:id', UserController.updateUser);
router.delete('/:id', UserController.deleteUser);

export default router;

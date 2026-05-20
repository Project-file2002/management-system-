/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router } from 'express';
import { AuthController } from '../controllers/authController';
import { verifyTokenMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.post('/login', AuthController.login);
router.get('/session', verifyTokenMiddleware, AuthController.getCurrentSession);

export default router;

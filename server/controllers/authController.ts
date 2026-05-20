/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { AuthService } from '../services/authService';
import { UserRepository } from '../repositories/userRepository';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';

export class AuthController {
  public static async login(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const result = await AuthService.authenticate(email, password);
      if (!result) {
        res.status(401).json({ error: 'Invalid email credentials or inactive user account.' });
        return;
      }

      res.status(200).json({
        message: 'Successfully authenticated.',
        user: result.user,
        token: result.token,
      });
    } catch (error) {
      console.error('[AUTH_CTRL] Login error:', error);
      res.status(500).json({ error: 'Internal system authentication failure.' });
    }
  }

  public static async getCurrentSession(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({ error: 'Unauthorized session.' });
        return;
      }

      const user = await UserRepository.getById(req.user.userId);
      if (!user || user.status === 'Inactive') {
        res.status(401).json({ error: 'User slot invalid or suspended.' });
        return;
      }

      const { password_hash, ...safeUser } = user;
      res.status(200).json({
        user: safeUser,
      });
    } catch {
      res.status(500).json({ error: 'Failed validating active session.' });
    }
  }
}

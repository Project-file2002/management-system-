/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Response } from 'express';
import { UserRepository } from '../repositories/userRepository';
import { hashPassword } from '../repositories/dataStore';
import { User, UserRole } from '../../src/types';
import { AuthenticatedRequest } from '../middlewares/authMiddleware';

export class UserController {
  public static async getAllUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const users = (await UserRepository.getAll()).map(({ password_hash, ...u }) => u);
      res.status(200).json(users);
    } catch {
      res.status(500).json({ error: 'Failed retrieving user database.' });
    }
  }

  public static async createUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { name, email, password, role, status } = req.body;

      if (!name || !email || !password || !role) {
        res.status(400).json({ error: 'All fields (name, email, password, role) are required.' });
        return;
      }

      // Check for uniqueness
      const existing = await UserRepository.getByEmail(email);
      if (existing) {
        res.status(400).json({ error: 'A user with this email database entry already exists.' });
        return;
      }

      const user_id = `usr_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
      const newUser: User = {
        user_id,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password_hash: hashPassword(password),
        role: role as UserRole,
        status: status || 'Active',
        created_at: new Date().toISOString(),
      };

      await UserRepository.create(newUser);
      
      const { password_hash, ...safeUser } = newUser;
      res.status(201).json({
        message: 'User created successfully.',
        user: safeUser,
      });
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: 'Unable to populate user slot.' });
    }
  }

  public static async updateUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { name, email, role, status, password } = req.body;

      const user = await UserRepository.getById(id);
      if (!user) {
        res.status(404).json({ error: 'User slot not found.' });
        return;
      }

      const updates: Partial<User> = {};
      if (name !== undefined) updates.name = name;
      if (email !== undefined) {
        const exist = await UserRepository.getByEmail(email);
        if (exist && exist.user_id !== id) {
          res.status(400).json({ error: 'Email address taken.' });
          return;
        }
        updates.email = email.toLowerCase().trim();
      }
      if (role !== undefined) updates.role = role as UserRole;
      if (status !== undefined) updates.status = status;
      if (password) updates.password_hash = hashPassword(password);

      const updated = await UserRepository.update(id, updates);
      if (!updated) {
        res.status(404).json({ error: 'Error applying updates.' });
        return;
      }

      const { password_hash, ...safeUser } = updated;
      res.status(200).json({
        message: 'User updated successfully.',
        user: safeUser,
      });
    } catch {
      res.status(500).json({ error: 'Could not update user metadata.' });
    }
  }

  public static async deleteUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const success = await UserRepository.delete(id);
      if (!success) {
        res.status(404).json({ error: 'User does not exist.' });
        return;
      }

      res.status(200).json({ message: 'User deleted from tracking nodes.' });
    } catch {
      res.status(500).json({ error: 'Internal system delete error.' });
    }
  }
}

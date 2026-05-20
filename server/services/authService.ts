/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import crypto from 'crypto';
import { UserRepository } from '../repositories/userRepository';
import { hashPassword } from '../repositories/dataStore';
import { User, UserRole } from '../../src/types';

const SECRET_KEY = 'management_secret_signing_key_2026';

export interface TokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  exp: number;
}

export class AuthService {
  // Signs standard securely verified stateful string tokens
  public static signToken(user: User): string {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payloadObject: TokenPayload = {
      userId: user.user_id,
      email: user.email,
      role: user.role,
      exp: Date.now() + 24 * 60 * 60 * 1000, // 24 Hours
    };
    const payload = Buffer.from(JSON.stringify(payloadObject)).toString('base64url');
    
    // Create Hmac signature
    const signature = crypto
      .createHmac('sha256', SECRET_KEY)
      .update(`${header}.${payload}`)
      .digest('base64url');

    return `${header}.${payload}.${signature}`;
  }

  // Verifies signature integrity
  public static verifyToken(token: string): TokenPayload | null {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, payload, signature] = parts;
    const expectedSignature = crypto
      .createHmac('sha256', SECRET_KEY)
      .update(`${header}.${payload}`)
      .digest('base64url');

    if (signature !== expectedSignature) {
      return null; // Forgery check
    }

    try {
      const decodedPayload: TokenPayload = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf8')
      );

      if (decodedPayload.exp < Date.now()) {
        return null; // Expired check
      }

      return decodedPayload;
    } catch {
      return null;
    }
  }

  public static async authenticate(email: string, passwordUnencoded: string): Promise<{ user: User; token: string } | null> {
    const user = await UserRepository.getByEmail(email);
    if (!user || user.status === 'Inactive') return null;

    const hash = hashPassword(passwordUnencoded);
    if (user.password_hash !== hash) return null;

    const token = this.signToken(user);
    const { password_hash, ...safeUser } = user;

    return {
      user: safeUser as User,
      token,
    };
  }
}

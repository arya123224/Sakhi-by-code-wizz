import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import type { Response } from 'express';
import { env } from '../../config/env.js';
import { hashToken } from '../../lib/crypto.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

export type SafeUser = { id: string; name: string; email: string | null; provider: string; joinedAt: Date };

export async function registerWithPassword(name: string, email: string, password: string): Promise<SafeUser> {
  const normalizedEmail = email.trim().toLowerCase();
  if (await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } })) {
    throw new AppError(409, 'EMAIL_ALREADY_REGISTERED', 'An account already exists for this email.');
  }
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      authProvider: 'email',
      profile: { create: {} },
      privacySettings: { create: {} },
      cycleSettings: { create: {} },
    },
    select: { id: true, name: true, email: true, authProvider: true, createdAt: true },
  });
  return { id: user.id, name: user.name, email: user.email, provider: user.authProvider, joinedAt: user.createdAt };
}

export async function authenticateWithPassword(email: string, password: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, password))) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }
  return { id: user.id, name: user.name, email: user.email, provider: user.authProvider, joinedAt: user.createdAt };
}

export async function createSession(userId: string, res: Response): Promise<void> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({ data: { userId, tokenHash: hashToken(token), expiresAt } });
  res.cookie(env.SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.cookieSecure || env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

export async function revokeSession(token: string | undefined): Promise<void> {
  if (!token) return;
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

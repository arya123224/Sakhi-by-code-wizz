import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { optionalAuth, requireAuth } from '../../middleware/auth.js';
import { asyncHandler, AppError } from '../../lib/errors.js';
import { validateBody } from '../../middleware/validate.js';
import { authenticateWithPassword, createSession, registerWithPassword, revokeSession } from './auth.service.js';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
const router = Router();
const authAttemptLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 12, standardHeaders: 'draft-7', legacyHeaders: false });
const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.email(), password: z.string().min(8).max(200) });
const loginSchema = z.object({ email: z.email(), password: z.string().min(1).max(200) });
router.get('/me', optionalAuth, (req, res) => {
    if (!req.user)
        return res.json({ authenticated: false, user: null });
    return res.json({ authenticated: true, user: req.user });
});
router.post('/register', authAttemptLimit, validateBody(registerSchema), asyncHandler(async (req, res) => {
    const user = await registerWithPassword(req.body.name, req.body.email, req.body.password);
    await createSession(user.id, res);
    res.status(201).json({ user });
}));
router.post('/login', authAttemptLimit, validateBody(loginSchema), asyncHandler(async (req, res) => {
    const user = await authenticateWithPassword(req.body.email, req.body.password);
    await createSession(user.id, res);
    res.json({ user });
}));
router.post('/logout', asyncHandler(async (req, res) => {
    await revokeSession(req.cookies?.[env.SESSION_COOKIE_NAME]);
    res.clearCookie(env.SESSION_COOKIE_NAME, { httpOnly: true, secure: env.cookieSecure || env.NODE_ENV === 'production', sameSite: 'lax', path: '/' });
    res.json({ ok: true });
}));
router.delete('/account', requireAuth, asyncHandler(async (req, res) => {
    await prisma.user.delete({ where: { id: req.user.id } });
    res.clearCookie(env.SESSION_COOKIE_NAME, { httpOnly: true, secure: env.cookieSecure || env.NODE_ENV === 'production', sameSite: 'lax', path: '/' });
    res.json({ ok: true });
}));
const unavailableProvider = (name) => asyncHandler(async (_req, _res) => {
    throw new AppError(503, 'AUTH_PROVIDER_NOT_CONFIGURED', `${name} sign-in is not configured. Add a verified provider adapter before enabling this option.`);
});
// Never trust the profile-only payload currently sent by the frontend as proof of Google identity.
router.post('/google', unavailableProvider('Google'));
router.post('/send-otp', unavailableProvider('Phone/email OTP'));
router.post('/verify-otp', unavailableProvider('Phone/email OTP'));
router.post('/forgot-password', unavailableProvider('Password reset email'));
export default router;
//# sourceMappingURL=auth.routes.js.map
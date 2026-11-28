import { env } from '../config/env.js';
import { hashToken } from '../lib/crypto.js';
import { asyncHandler, AppError } from '../lib/errors.js';
import { prisma } from '../lib/prisma.js';
export const optionalAuth = asyncHandler(async (req, _res, next) => {
    const token = req.cookies?.[env.SESSION_COOKIE_NAME];
    if (!token || typeof token !== 'string')
        return next();
    const session = await prisma.session.findUnique({
        where: { tokenHash: hashToken(token) },
        include: { user: { select: { id: true, name: true, email: true, authProvider: true, createdAt: true } } },
    });
    if (!session)
        return next();
    if (session.expiresAt <= new Date()) {
        await prisma.session.delete({ where: { id: session.id } });
        return next();
    }
    req.user = { id: session.user.id, name: session.user.name, email: session.user.email, provider: session.user.authProvider, joinedAt: session.user.createdAt.toISOString() };
    req.sessionToken = token;
    next();
});
export const requireAuth = (req, res, next) => {
    optionalAuth(req, res, (error) => {
        if (error)
            return next(error);
        if (!req.user)
            return next(new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.'));
        next();
    });
};
//# sourceMappingURL=auth.js.map
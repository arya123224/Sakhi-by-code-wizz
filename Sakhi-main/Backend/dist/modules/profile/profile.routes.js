import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { validateBody } from '../../middleware/validate.js';
const router = Router();
const profileSchema = z.object({
    name: z.string().trim().min(2).max(80),
    avatar: z.string().max(16).default('🌸'),
    bloodGroup: z.string().max(8).optional().nullable(),
    phone: z.string().max(32).optional().nullable(),
    parentsPhone: z.string().max(32).optional().nullable(),
    email: z.union([z.email(), z.literal('')]).optional().nullable(),
    parentsEmail: z.union([z.email(), z.literal('')]).optional().nullable(),
    emergencyNote: z.string().max(500).optional().nullable(),
});
router.get('/', asyncHandler(async (req, res) => {
    const [user, profile, contact] = await Promise.all([
        prisma.user.findUniqueOrThrow({ where: { id: req.user.id }, select: { name: true, email: true } }),
        prisma.profile.findUnique({ where: { userId: req.user.id } }),
        prisma.emergencyContact.findFirst({ where: { userId: req.user.id, isPrimary: true } }),
    ]);
    res.json({ profile: {
            name: user.name,
            avatar: profile?.avatar ?? '🌸',
            bloodGroup: profile?.bloodGroup ?? 'Unknown',
            phone: profile?.phone ?? '',
            parentsPhone: contact?.phone ?? '',
            email: user.email ?? '',
            parentsEmail: contact?.email ?? '',
            emergencyNote: profile?.emergencyNote ?? '',
        } });
}));
router.put('/', validateBody(profileSchema), asyncHandler(async (req, res) => {
    const body = req.body;
    const userId = req.user.id;
    await prisma.$transaction([
        prisma.user.update({ where: { id: userId }, data: { name: body.name, email: body.email === undefined ? undefined : (body.email || null) } }),
        prisma.profile.upsert({
            where: { userId },
            create: { userId, avatar: body.avatar, bloodGroup: body.bloodGroup || null, phone: body.phone || null, emergencyNote: body.emergencyNote || null },
            update: { avatar: body.avatar, bloodGroup: body.bloodGroup || null, phone: body.phone || null, emergencyNote: body.emergencyNote || null },
        }),
    ]);
    const primary = await prisma.emergencyContact.findFirst({ where: { userId, isPrimary: true } });
    if (body.parentsPhone || body.parentsEmail) {
        if (primary) {
            await prisma.emergencyContact.update({ where: { id: primary.id }, data: { name: 'Primary emergency contact', relationship: 'Parent / Guardian', phone: body.parentsPhone || null, email: body.parentsEmail || null } });
        }
        else {
            await prisma.emergencyContact.create({ data: { userId, name: 'Primary emergency contact', relationship: 'Parent / Guardian', phone: body.parentsPhone || null, email: body.parentsEmail || null, isPrimary: true } });
        }
    }
    else if (primary) {
        await prisma.emergencyContact.delete({ where: { id: primary.id } });
    }
    res.json({ ok: true, profile: { ...body, parentsPhone: body.parentsPhone || '', parentsEmail: body.parentsEmail || '' } });
}));
export default router;
//# sourceMappingURL=profile.routes.js.map
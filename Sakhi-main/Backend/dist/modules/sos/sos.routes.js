import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { validateBody } from '../../middleware/validate.js';
const router = Router();
const contactSchema = z.object({
    name: z.string().trim().min(1).max(80),
    relationship: z.string().max(50).optional().nullable(),
    phone: z.string().max(32).optional().nullable(),
    email: z.email().optional().nullable(),
    isPrimary: z.boolean().default(false),
}).refine((value) => Boolean(value.phone || value.email), 'Add a phone number or email.');
const draftSchema = z.object({ latitude: z.number().min(-90).max(90).optional(), longitude: z.number().min(-180).max(180).optional() });
router.get('/contacts', asyncHandler(async (req, res) => {
    const contacts = await prisma.emergencyContact.findMany({ where: { userId: req.user.id }, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] });
    res.json({ contacts });
}));
router.post('/contacts', validateBody(contactSchema), asyncHandler(async (req, res) => {
    const body = req.body;
    if (body.isPrimary)
        await prisma.emergencyContact.updateMany({ where: { userId: req.user.id }, data: { isPrimary: false } });
    const contact = await prisma.emergencyContact.create({ data: { ...body, userId: req.user.id } });
    res.status(201).json({ contact });
}));
router.put('/contacts/:id', validateBody(contactSchema), asyncHandler(async (req, res) => {
    const body = req.body;
    const existing = await prisma.emergencyContact.findFirst({ where: { id: req.params.id, userId: req.user.id }, select: { id: true } });
    if (!existing)
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Emergency contact not found.' } });
    if (body.isPrimary)
        await prisma.emergencyContact.updateMany({ where: { userId: req.user.id, id: { not: existing.id } }, data: { isPrimary: false } });
    const result = await prisma.emergencyContact.updateMany({ where: { id: req.params.id, userId: req.user.id }, data: body });
    if (!result.count)
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Emergency contact not found.' } });
    const contact = await prisma.emergencyContact.findFirstOrThrow({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ contact });
}));
router.delete('/contacts/:id', asyncHandler(async (req, res) => {
    await prisma.emergencyContact.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ ok: true });
}));
// Returns a draft only. It never saves GPS coordinates or sends a message.
router.post('/draft', validateBody(draftSchema), asyncHandler(async (req, res) => {
    const { latitude, longitude } = req.body;
    const [user, profile] = await Promise.all([
        prisma.user.findUniqueOrThrow({ where: { id: req.user.id }, select: { name: true } }),
        prisma.profile.findUnique({ where: { userId: req.user.id }, select: { bloodGroup: true, emergencyNote: true } }),
    ]);
    const location = latitude !== undefined && longitude !== undefined
        ? `My location: https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`
        : 'I need help. I will share my location if I can.';
    const details = [profile?.bloodGroup && profile.bloodGroup !== 'Unknown' ? `Blood group: ${profile.bloodGroup}` : '', profile?.emergencyNote ? `Medical note: ${profile.emergencyNote}` : ''].filter(Boolean).join('\n');
    const message = [`SOS — ${user.name} may need help.`, location, details].filter(Boolean).join('\n');
    res.json({ message, delivery: 'not_sent' });
}));
export default router;
//# sourceMappingURL=sos.routes.js.map
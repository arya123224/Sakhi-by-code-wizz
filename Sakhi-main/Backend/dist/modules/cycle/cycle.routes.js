import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { validateBody } from '../../middleware/validate.js';
import { dateOnlySchema, toDateOnly } from '../../lib/dates.js';
const router = Router();
const dateString = dateOnlySchema;
const settingsSchema = z.object({
    lastPeriodDate: dateString.nullable().optional(),
    cycleLength: z.number().int().min(14).max(60),
    bleedDuration: z.number().int().min(1).max(15),
});
const logSchema = z.object({
    flow: z.string().max(30).default('None'),
    mood: z.string().max(40).optional().nullable(),
    symptoms: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
    notes: z.string().max(2000).optional().nullable(),
});
const asDate = toDateOnly;
router.get('/settings', asyncHandler(async (req, res) => {
    const settings = await prisma.cycleSettings.findUnique({ where: { userId: req.user.id } });
    res.json({ settings: settings ? {
            lastPeriodDate: settings.lastPeriodDate?.toISOString().slice(0, 10) ?? null,
            cycleLength: settings.cycleLength,
            bleedDuration: settings.bleedDuration,
        } : null });
}));
router.put('/settings', validateBody(settingsSchema), asyncHandler(async (req, res) => {
    const body = req.body;
    const settings = await prisma.cycleSettings.upsert({
        where: { userId: req.user.id },
        create: { userId: req.user.id, cycleLength: body.cycleLength, bleedDuration: body.bleedDuration, lastPeriodDate: body.lastPeriodDate ? asDate(body.lastPeriodDate) : null },
        update: { cycleLength: body.cycleLength, bleedDuration: body.bleedDuration, lastPeriodDate: body.lastPeriodDate ? asDate(body.lastPeriodDate) : null },
    });
    res.json({ settings: { lastPeriodDate: settings.lastPeriodDate?.toISOString().slice(0, 10) ?? null, cycleLength: settings.cycleLength, bleedDuration: settings.bleedDuration } });
}));
router.get('/logs', asyncHandler(async (req, res) => {
    const from = typeof req.query.from === 'string' ? asDate(dateString.parse(req.query.from)) : new Date('1900-01-01T00:00:00.000Z');
    const to = typeof req.query.to === 'string' ? asDate(dateString.parse(req.query.to)) : new Date('2999-12-31T00:00:00.000Z');
    const logs = await prisma.cycleLog.findMany({ where: { userId: req.user.id, date: { gte: from, lte: to } }, orderBy: { date: 'desc' } });
    res.json({ logs: logs.map((log) => ({ ...log, date: log.date.toISOString().slice(0, 10), symptoms: JSON.parse(log.symptoms || '[]') })) });
}));
router.put('/logs/:date', validateBody(logSchema), asyncHandler(async (req, res) => {
    const date = dateString.parse(req.params.date);
    const body = req.body;
    const dbBody = { ...body, symptoms: JSON.stringify(body.symptoms ?? []) };
    const log = await prisma.cycleLog.upsert({
        where: { userId_date: { userId: req.user.id, date: asDate(date) } },
        create: { userId: req.user.id, date: asDate(date), ...dbBody },
        update: dbBody,
    });
    res.json({ log: { ...log, date: log.date.toISOString().slice(0, 10), symptoms: JSON.parse(log.symptoms || '[]') } });
}));
router.delete('/logs/:date', asyncHandler(async (req, res) => {
    const date = dateString.parse(req.params.date);
    await prisma.cycleLog.deleteMany({ where: { userId: req.user.id, date: asDate(date) } });
    res.json({ ok: true });
}));
export default router;
//# sourceMappingURL=cycle.routes.js.map
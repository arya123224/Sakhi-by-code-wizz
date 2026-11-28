import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { validateBody } from '../../middleware/validate.js';
import { dateOnlySchema, toDateOnly } from '../../lib/dates.js';
const router = Router();
const dateString = dateOnlySchema;
const asDate = toDateOnly;
const wearableSchema = z.object({
    summaries: z.array(z.object({
        date: dateString,
        steps: z.number().int().min(0).max(500000).nullable().optional(),
        sleepMinutes: z.number().int().min(0).max(1440).nullable().optional(),
        restingHeartRate: z.number().int().min(20).max(250).nullable().optional(),
        sourceUpdatedAt: z.string().datetime().nullable().optional(),
    })).min(1).max(90),
});
router.get('/timeline', asyncHandler(async (req, res) => {
    const from = typeof req.query.from === 'string' ? asDate(dateString.parse(req.query.from)) : new Date(Date.now() - 90 * 86400000);
    const to = typeof req.query.to === 'string' ? asDate(dateString.parse(req.query.to)) : new Date();
    const userId = req.user.id;
    const preferences = await prisma.privacySettings.findUnique({ where: { userId } });
    const [cycle, wellness, workouts, wearable] = await Promise.all([
        prisma.cycleLog.findMany({ where: { userId, date: { gte: from, lte: to } }, orderBy: { date: 'desc' } }),
        prisma.dailyWellness.findMany({ where: { userId, date: { gte: from, lte: to } }, orderBy: { date: 'desc' } }),
        prisma.workout.findMany({ where: { userId, date: { gte: from, lte: to } }, orderBy: { date: 'desc' } }),
        preferences?.wearableData ? prisma.wearableDailySummary.findMany({ where: { userId, date: { gte: from, lte: to } }, orderBy: { date: 'desc' } }) : Promise.resolve([]),
    ]);
    res.json({ timeline: [
            ...cycle.map((entry) => ({ kind: 'cycle', date: entry.date.toISOString().slice(0, 10), data: { flow: entry.flow, mood: entry.mood, symptoms: entry.symptoms, notes: entry.notes } })),
            ...wellness.map((entry) => ({ kind: 'wellness', date: entry.date.toISOString().slice(0, 10), data: { waterGlasses: entry.waterGlasses, stepCount: entry.stepCount, stepGoal: entry.stepGoal, sleepMinutes: entry.sleepMinutes, mood: entry.mood, notes: entry.notes } })),
            ...workouts.map((entry) => ({ kind: 'workout', date: entry.date.toISOString().slice(0, 10), data: { type: entry.type, durationMinutes: entry.durationMinutes, intensity: entry.intensity, moodAfter: entry.moodAfter, notes: entry.notes } })),
            ...wearable.map((entry) => ({ kind: 'wearable', date: entry.date.toISOString().slice(0, 10), data: { provider: entry.provider, steps: entry.steps, sleepMinutes: entry.sleepMinutes, restingHeartRate: entry.restingHeartRate, sourceUpdatedAt: entry.sourceUpdatedAt } })),
        ].sort((a, b) => b.date.localeCompare(a.date)) });
}));
// Native/mobile integrations must obtain OS permission before sending these user-approved summaries.
router.post('/wearables/:provider/summaries', validateBody(wearableSchema), asyncHandler(async (req, res) => {
    const provider = z.enum(['apple-health', 'health-connect']).parse(req.params.provider);
    const userId = req.user.id;
    const preferences = await prisma.privacySettings.findUnique({ where: { userId } });
    if (!preferences?.wearableData)
        throw new AppError(403, 'WEARABLE_CONSENT_REQUIRED', 'Enable wearable data access before importing summaries.');
    const body = req.body;
    const saved = await prisma.$transaction(body.summaries.map((summary) => prisma.wearableDailySummary.upsert({
        where: { userId_provider_date: { userId, provider, date: asDate(summary.date) } },
        create: { userId, provider, date: asDate(summary.date), steps: summary.steps, sleepMinutes: summary.sleepMinutes, restingHeartRate: summary.restingHeartRate, sourceUpdatedAt: summary.sourceUpdatedAt ? new Date(summary.sourceUpdatedAt) : null },
        update: { steps: summary.steps, sleepMinutes: summary.sleepMinutes, restingHeartRate: summary.restingHeartRate, sourceUpdatedAt: summary.sourceUpdatedAt ? new Date(summary.sourceUpdatedAt) : null },
    })));
    res.status(202).json({ imported: saved.length });
}));
router.delete('/wearables/:provider', asyncHandler(async (req, res) => {
    const provider = z.enum(['apple-health', 'health-connect']).parse(req.params.provider);
    await prisma.wearableDailySummary.deleteMany({ where: { userId: req.user.id, provider } });
    await prisma.wearableConnection.updateMany({ where: { userId: req.user.id, provider }, data: { revokedAt: new Date(), tokenCipher: null } });
    res.json({ ok: true });
}));
export default router;
//# sourceMappingURL=health.routes.js.map
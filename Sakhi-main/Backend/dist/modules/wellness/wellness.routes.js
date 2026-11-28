import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { validateBody } from '../../middleware/validate.js';
import { dateOnlySchema, toDateOnly } from '../../lib/dates.js';
const router = Router();
const dateString = dateOnlySchema;
const asDate = toDateOnly;
const dailySchema = z.object({
    waterGlasses: z.number().int().min(0).max(100),
    stepCount: z.number().int().min(0).max(500000),
    stepGoal: z.number().int().min(0).max(100000).default(8000),
    mood: z.string().max(40).nullable().optional(),
    sleepMinutes: z.number().int().min(0).max(1440).nullable().optional(),
    notes: z.string().max(2000).nullable().optional(),
});
const workoutSchema = z.object({
    date: dateString,
    type: z.string().trim().min(1).max(80),
    durationMinutes: z.number().int().min(1).max(1440),
    intensity: z.string().max(30),
    moodAfter: z.string().max(80).nullable().optional(),
    notes: z.string().max(2000).nullable().optional(),
});
router.get('/daily/:date', asyncHandler(async (req, res) => {
    const date = dateString.parse(req.params.date);
    const entry = await prisma.dailyWellness.findUnique({ where: { userId_date: { userId: req.user.id, date: asDate(date) } } });
    res.json({ entry: entry ? { ...entry, date } : null });
}));
router.put('/daily/:date', validateBody(dailySchema), asyncHandler(async (req, res) => {
    const date = dateString.parse(req.params.date);
    const body = req.body;
    const entry = await prisma.dailyWellness.upsert({
        where: { userId_date: { userId: req.user.id, date: asDate(date) } },
        create: { userId: req.user.id, date: asDate(date), ...body },
        update: body,
    });
    res.json({ entry: { ...entry, date } });
}));
router.get('/workouts', asyncHandler(async (req, res) => {
    const workouts = await prisma.workout.findMany({ where: { userId: req.user.id }, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }], take: 100 });
    res.json({ workouts: workouts.map((workout) => ({ ...workout, date: workout.date.toISOString().slice(0, 10) })) });
}));
router.post('/workouts', validateBody(workoutSchema), asyncHandler(async (req, res) => {
    const body = req.body;
    const workout = await prisma.workout.create({ data: { ...body, date: asDate(body.date), userId: req.user.id } });
    res.status(201).json({ workout: { ...workout, date: body.date } });
}));
router.put('/workouts/:id', validateBody(workoutSchema), asyncHandler(async (req, res) => {
    const body = req.body;
    const result = await prisma.workout.updateMany({
        where: { id: req.params.id, userId: req.user.id },
        data: { ...body, date: asDate(body.date) },
    });
    if (!result.count)
        return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Workout not found.' } });
    const workout = await prisma.workout.findFirstOrThrow({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ workout: { ...workout, date: body.date } });
}));
router.delete('/workouts/:id', asyncHandler(async (req, res) => {
    await prisma.workout.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ ok: true });
}));
export default router;
//# sourceMappingURL=wellness.routes.js.map
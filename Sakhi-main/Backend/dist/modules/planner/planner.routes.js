import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { validateBody } from '../../middleware/validate.js';
import { dateOnlySchema, toDateOnly } from '../../lib/dates.js';
const router = Router();
const dateString = dateOnlySchema;
const task = z.object({ id: z.string().max(80), title: z.string().trim().min(1).max(180), completed: z.boolean(), category: z.string().max(40) });
const plannerSchema = z.object({
    mood: z.string().max(40).nullable().optional(),
    priorities: z.array(z.string().max(180)).max(12),
    completedPriorities: z.array(z.boolean()).max(12),
    tasks: z.array(task).max(100),
    brainDump: z.string().max(12000).default(''),
});
const asDate = toDateOnly;
// Helper: serialize arrays/objects to JSON string for SQLite storage
function toDb(body) {
    return {
        mood: body.mood,
        priorities: JSON.stringify(body.priorities ?? []),
        completedPriorities: JSON.stringify(body.completedPriorities ?? []),
        tasks: JSON.stringify(body.tasks ?? []),
        brainDump: body.brainDump,
    };
}
// Helper: parse JSON strings back to arrays when reading from SQLite
function fromDb(planner, date) {
    return {
        date,
        mood: planner.mood,
        priorities: JSON.parse(planner.priorities || '[]'),
        completedPriorities: JSON.parse(planner.completedPriorities || '[]'),
        tasks: JSON.parse(planner.tasks || '[]'),
        brainDump: planner.brainDump,
    };
}
router.get('/:date', asyncHandler(async (req, res) => {
    const date = dateString.parse(req.params.date);
    const planner = await prisma.plannerDay.findUnique({ where: { userId_date: { userId: req.user.id, date: asDate(date) } } });
    res.json({ planner: planner ? fromDb(planner, date) : null });
}));
router.put('/:date', validateBody(plannerSchema), asyncHandler(async (req, res) => {
    const date = dateString.parse(req.params.date);
    const body = req.body;
    const dbData = toDb(body);
    const planner = await prisma.plannerDay.upsert({
        where: { userId_date: { userId: req.user.id, date: asDate(date) } },
        create: { userId: req.user.id, date: asDate(date), ...dbData },
        update: dbData,
    });
    res.json({ planner: fromDb(planner, date) });
}));
export default router;
//# sourceMappingURL=planner.routes.js.map
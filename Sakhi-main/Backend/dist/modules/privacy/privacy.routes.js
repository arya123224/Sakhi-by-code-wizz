import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../../lib/errors.js';
import { decryptSensitiveValue, encryptSensitiveValue } from '../../lib/crypto.js';
import { prisma } from '../../lib/prisma.js';
import { validateBody } from '../../middleware/validate.js';
const router = Router();
const preferencesSchema = z.object({
    aiProcessing: z.boolean().optional(),
    healthMemory: z.boolean().optional(),
    useSavedContext: z.boolean().optional(),
    wearableData: z.boolean().optional(),
    inAppPrompts: z.boolean().optional(),
    medicalReportAnalysis: z.boolean().optional(),
}).strict();
const memorySchema = z.object({ category: z.string().trim().min(1).max(40), value: z.string().trim().min(1).max(2000) });
router.get('/preferences', asyncHandler(async (req, res) => {
    const preferences = await prisma.privacySettings.upsert({ where: { userId: req.user.id }, create: { userId: req.user.id }, update: {} });
    res.json({ preferences });
}));
router.put('/preferences', validateBody(preferencesSchema), asyncHandler(async (req, res) => {
    const changes = req.body;
    const current = await prisma.privacySettings.findUnique({ where: { userId: req.user.id } });
    const healthMemory = changes.healthMemory ?? current?.healthMemory ?? false;
    if (changes.useSavedContext === true && !healthMemory) {
        throw new AppError(409, 'MEMORY_CONSENT_REQUIRED', 'Allow health memory before choosing to use saved context.');
    }
    const preferences = await prisma.privacySettings.upsert({
        where: { userId: req.user.id },
        create: { userId: req.user.id, ...changes, useSavedContext: changes.useSavedContext && healthMemory },
        update: { ...changes, ...(!healthMemory ? { useSavedContext: false } : {}) },
    });
    const purposeByKey = {
        aiProcessing: 'AI_PROCESSING', healthMemory: 'HEALTH_MEMORY', wearableData: 'WEARABLE_DATA',
        inAppPrompts: 'IN_APP_PROMPTS', medicalReportAnalysis: 'MEDICAL_REPORTS',
    };
    const records = Object.entries(changes)
        .filter(([key]) => key in purposeByKey)
        .map(([key, granted]) => ({ userId: req.user.id, purpose: purposeByKey[key], granted: granted }));
    if (records.length)
        await prisma.consentRecord.createMany({ data: records });
    if (!healthMemory)
        await prisma.healthMemory.deleteMany({ where: { userId: req.user.id } });
    res.json({ preferences });
}));
router.get('/memory', asyncHandler(async (req, res) => {
    const preferences = await prisma.privacySettings.findUnique({ where: { userId: req.user.id } });
    if (!preferences?.healthMemory)
        throw new AppError(403, 'MEMORY_CONSENT_REQUIRED', 'Health memory is not enabled.');
    const rows = await prisma.healthMemory.findMany({ where: { userId: req.user.id }, orderBy: { createdAt: 'desc' } });
    res.json({ memories: rows.map((row) => ({ id: row.id, category: row.category, value: decryptSensitiveValue(row.encryptedValue), createdAt: row.createdAt })) });
}));
router.post('/memory', validateBody(memorySchema), asyncHandler(async (req, res) => {
    const preferences = await prisma.privacySettings.findUnique({ where: { userId: req.user.id } });
    if (!preferences?.healthMemory)
        throw new AppError(403, 'MEMORY_CONSENT_REQUIRED', 'Enable health memory before saving personal context.');
    const body = req.body;
    const memory = await prisma.healthMemory.create({ data: { userId: req.user.id, category: body.category, encryptedValue: encryptSensitiveValue(body.value) } });
    res.status(201).json({ memory: { id: memory.id, category: memory.category, createdAt: memory.createdAt } });
}));
router.delete('/memory/:id', asyncHandler(async (req, res) => {
    await prisma.healthMemory.deleteMany({ where: { id: req.params.id, userId: req.user.id } });
    res.json({ ok: true });
}));
router.delete('/memory', asyncHandler(async (req, res) => {
    await prisma.healthMemory.deleteMany({ where: { userId: req.user.id } });
    await prisma.privacySettings.updateMany({ where: { userId: req.user.id }, data: { useSavedContext: false } });
    res.json({ ok: true });
}));
export default router;
//# sourceMappingURL=privacy.routes.js.map
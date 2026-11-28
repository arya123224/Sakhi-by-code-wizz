import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { validateBody } from '../../middleware/validate.js';
import { optionalAuth } from '../../middleware/auth.js';
import { handleChatRequest, handleReportAnalysis } from './chatbot.service.js';
const router = Router();
const siaChatSchema = z.object({
    message: z.string().optional(),
    history: z.array(z.any()).default([]),
    permittedContext: z.any().optional(),
    languagePref: z.string().optional(),
    stylePref: z.string().optional(),
    personaPref: z.string().optional(),
    isAdultConfirmed: z.boolean().optional(),
    allowLightPlayfulness: z.boolean().optional(),
    flirtStoppedInSession: z.boolean().optional(),
    countryOrRegion: z.string().optional(),
    previousPersona: z.string().optional(),
    attachment: z.any().optional(),
});
router.post('/chat', optionalAuth, validateBody(siaChatSchema), asyncHandler(async (req, res) => {
    const result = await handleChatRequest(req.body);
    res.json(result);
}));
const reportSchema = z.object({
    reportText: z.string().optional(),
    imageBase64: z.string().optional(),
    mimeType: z.string().optional(),
    fileName: z.string().optional(),
});
router.post('/report/analyze', optionalAuth, validateBody(reportSchema), asyncHandler(async (req, res) => {
    const result = await handleReportAnalysis(req.body);
    res.json(result);
}));
export default router;
//# sourceMappingURL=chatbot.routes.js.map
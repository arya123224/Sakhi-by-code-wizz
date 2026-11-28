import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { validateBody } from '../../middleware/validate.js';
import { optionalAuth } from '../../middleware/auth.js';
import { handleSiaChatRequest } from './sia.service.js';
import { handleMayaChatRequest, handleReportAnalysis } from './maya.service.js';

const router = Router();

const chatSchema = z.object({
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

// Sia - Advanced persona-based chatbot
router.post('/sia', optionalAuth, validateBody(chatSchema), asyncHandler(async (req: Request, res: Response) => {
  const result = await handleSiaChatRequest(req.body);
  res.json(result);
}));

// Maya - Health companion chatbot
router.post('/maya', optionalAuth, validateBody(chatSchema), asyncHandler(async (req: Request, res: Response) => {
  const result = await handleMayaChatRequest(req.body);
  res.json(result);
}));

// Legacy endpoint - routes to Maya for backwards compatibility
router.post('/chat', optionalAuth, validateBody(chatSchema), asyncHandler(async (req: Request, res: Response) => {
  const result = await handleMayaChatRequest(req.body);
  res.json(result);
}));

const reportSchema = z.object({
  reportText: z.string().optional(),
  imageBase64: z.string().optional(),
  mimeType: z.string().optional(),
  fileName: z.string().optional(),
});

router.post('/report/analyze', optionalAuth, validateBody(reportSchema), asyncHandler(async (req: Request, res: Response) => {
  const result = await handleReportAnalysis(req.body);
  res.json(result);
}));

export default router;

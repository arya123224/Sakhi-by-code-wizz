import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { validateBody } from '../../middleware/validate.js';
import { generateSiaReply } from './assistant.service.js';

const router = Router();
const chatSchema = z.object({
  question: z.string().trim().min(1).max(4000).optional(),
  message: z.string().trim().min(1).max(4000).optional(),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(4000) })).max(8).default([]),
  contextChoice: z.enum(['continue', 'fresh']).optional(),
  // Accepted for compatibility with the current UI, but never trusted or forwarded to the model.
  userProfile: z.unknown().optional(),
}).refine((value) => Boolean(value.question || value.message), 'A message is required.');

const handle = (mode: 'companion' | 'emotional-support') => asyncHandler(async (req, res) => {
  const body = req.body as z.infer<typeof chatSchema>;
  const message = body.message || body.question!;
  const reply = await generateSiaReply(req.user!.id, message, body.history, { mode, contextChoice: body.contextChoice });
  res.json({ reply });
});

router.post('/companion', validateBody(chatSchema), handle('companion'));
router.post('/therapist', validateBody(chatSchema), handle('emotional-support'));

export default router;

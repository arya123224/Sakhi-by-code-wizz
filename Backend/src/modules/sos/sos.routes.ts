import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { validateBody } from '../../middleware/validate.js';
import crypto from 'crypto';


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
  const contacts = await prisma.emergencyContact.findMany({ where: { userId: req.user!.id }, orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] });
  res.json({ contacts });
}));

router.post('/contacts', validateBody(contactSchema), asyncHandler(async (req, res) => {
  const body = req.body as z.infer<typeof contactSchema>;
  if (body.isPrimary) await prisma.emergencyContact.updateMany({ where: { userId: req.user!.id }, data: { isPrimary: false } });
  const contact = await prisma.emergencyContact.create({ data: { ...body, userId: req.user!.id } });
  res.status(201).json({ contact });
}));

router.put('/contacts/:id', validateBody(contactSchema), asyncHandler(async (req, res) => {
  const body = req.body as z.infer<typeof contactSchema>;
  const existing = await prisma.emergencyContact.findFirst({ where: { id: req.params.id, userId: req.user!.id }, select: { id: true } });
  if (!existing) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Emergency contact not found.' } });
  if (body.isPrimary) await prisma.emergencyContact.updateMany({ where: { userId: req.user!.id, id: { not: existing.id } }, data: { isPrimary: false } });
  const result = await prisma.emergencyContact.updateMany({ where: { id: req.params.id, userId: req.user!.id }, data: body });
  if (!result.count) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Emergency contact not found.' } });
  const contact = await prisma.emergencyContact.findFirstOrThrow({ where: { id: req.params.id, userId: req.user!.id } });
  res.json({ contact });
}));

router.delete('/contacts/:id', asyncHandler(async (req, res) => {
  await prisma.emergencyContact.deleteMany({ where: { id: req.params.id, userId: req.user!.id } });
  res.json({ ok: true });
}));

// Returns a draft only. It never saves GPS coordinates or sends a message.
router.post('/draft', validateBody(draftSchema), asyncHandler(async (req, res) => {
  const { latitude, longitude } = req.body as z.infer<typeof draftSchema>;
  const [user, profile] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: req.user!.id }, select: { name: true } }),
    prisma.profile.findUnique({ where: { userId: req.user!.id }, select: { bloodGroup: true, emergencyNote: true } }),
  ]);
  const location = latitude !== undefined && longitude !== undefined
    ? `My location: https://maps.google.com/?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`
    : 'I need help. I will share my location if I can.';
  const details = [profile?.bloodGroup && profile.bloodGroup !== 'Unknown' ? `Blood group: ${profile.bloodGroup}` : '', profile?.emergencyNote ? `Medical note: ${profile.emergencyNote}` : ''].filter(Boolean).join('\n');
  const message = [`SOS — ${user.name} may need help.`, location, details].filter(Boolean).join('\n');
  res.json({ message, delivery: 'not_sent' });
}));
// ===== LIVE LOCATION TRACKING ENDPOINTS =====

// Generate secure token for location sharing
function generateSecureToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

// Start live location session
router.post('/live-location/start', asyncHandler(async (req, res) => {
  // Check for existing active session
  const existingSession = await prisma.liveLocationSession.findFirst({
    where: {
      userId: req.user!.id,
      isActive: true,
      expiresAt: { gt: new Date() }
    }
  });

  if (existingSession) {
    return res.json({
      session: existingSession,
      shareUrl: `${process.env.FRONTEND_URL || 'http://localhost:3002'}/emergency/live/${existingSession.shareToken}`
    });
  }

  // Create new session (expires in 24 hours)
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 24);

  const session = await prisma.liveLocationSession.create({
    data: {
      userId: req.user!.id,
      shareToken: generateSecureToken(),
      isActive: true,
      expiresAt
    }
  });

  res.status(201).json({
    session,
    shareUrl: `${process.env.FRONTEND_URL || 'http://localhost:3002'}/emergency/live/${session.shareToken}`
  });
}));

// Update location
const locationUpdateSchema = z.object({
  sessionId: z.string().cuid(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().optional()
});

router.post('/live-location/update', validateBody(locationUpdateSchema), asyncHandler(async (req, res) => {
  const { sessionId, latitude, longitude, accuracy } = req.body as z.infer<typeof locationUpdateSchema>;

  const session = await prisma.liveLocationSession.findFirst({
    where: {
      id: sessionId,
      userId: req.user!.id,
      isActive: true,
      expiresAt: { gt: new Date() }
    }
  });

  if (!session) {
    return res.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Active location session not found.' } });
  }

  const updated = await prisma.liveLocationSession.update({
    where: { id: sessionId },
    data: {
      latitude,
      longitude,
      accuracy,
      lastUpdatedAt: new Date()
    }
  });

  res.json({ session: updated });
}));

// Get active session
router.get('/live-location/session', asyncHandler(async (req, res) => {
  const session = await prisma.liveLocationSession.findFirst({
    where: {
      userId: req.user!.id,
      isActive: true,
      expiresAt: { gt: new Date() }
    }
  });

  if (!session) {
    return res.status(404).json({ error: { code: 'NO_ACTIVE_SESSION', message: 'No active location session found.' } });
  }

  res.json({
    session,
    shareUrl: `${process.env.FRONTEND_URL || 'http://localhost:3002'}/emergency/live/${session.shareToken}`
  });
}));

// Stop location sharing
router.post('/live-location/stop/:sessionId', asyncHandler(async (req, res) => {
  const session = await prisma.liveLocationSession.findFirst({
    where: {
      id: req.params.sessionId,
      userId: req.user!.id
    }
  });

  if (!session) {
    return res.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Location session not found.' } });
  }

  await prisma.liveLocationSession.update({
    where: { id: req.params.sessionId },
    data: {
      isActive: false,
      revokedAt: new Date()
    }
  });

  res.json({ ok: true, message: 'Location sharing stopped.' });
}));

// Public endpoint: View shared location (no auth required)
router.get('/live-location/view/:token', asyncHandler(async (req, res) => {
  const session = await prisma.liveLocationSession.findFirst({
    where: {
      shareToken: req.params.token,
      isActive: true,
      expiresAt: { gt: new Date() },
      revokedAt: null
    },
    select: {
      id: true,
      latitude: true,
      longitude: true,
      accuracy: true,
      lastUpdatedAt: true,
      expiresAt: true,
      isActive: true
    }
  });

  if (!session) {
    return res.status(404).json({
      error: { code: 'SESSION_INVALID', message: 'Location sharing session is invalid, expired, or has been revoked.' }
    });
  }

  res.json({ session });
}));

export default router;

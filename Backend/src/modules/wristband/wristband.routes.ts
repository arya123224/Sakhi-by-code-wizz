import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';
import { optionalAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import {
  extractBandKeyFromRequest,
  generateBandApiKey,
  recordWristbandTelemetry,
  resolveSlotByApiKey,
  serializeSlot,
  serializeTelemetry,
} from './wristband.service.js';

const router = Router();

const createSlotSchema = z.object({
  ownerKey: z.string().trim().min(2).max(160).optional(),
  deviceName: z.string().trim().min(1).max(80).default('Sakhi Safety & Wellness Band'),
  deviceId: z.string().trim().max(120).optional().nullable(),
  autoSosEnabled: z.boolean().default(true),
  hrHighThreshold: z.coerce.number().int().min(90).max(240).default(145),
  hrLowThreshold: z.coerce.number().int().min(25).max(80).default(45),
  spo2LowThreshold: z.coerce.number().int().min(70).max(98).default(92),
  tempHighThreshold: z.coerce.number().min(36).max(43).default(38.2),
  rotate: z.boolean().default(true),
});

const updateSlotSchema = z.object({
  ownerKey: z.string().trim().min(2).max(160).optional(),
  deviceName: z.string().trim().min(1).max(80).optional(),
  deviceId: z.string().trim().max(120).optional().nullable(),
  autoSosEnabled: z.boolean().optional(),
  hrHighThreshold: z.coerce.number().int().min(90).max(240).optional(),
  hrLowThreshold: z.coerce.number().int().min(25).max(80).optional(),
  spo2LowThreshold: z.coerce.number().int().min(70).max(98).optional(),
  tempHighThreshold: z.coerce.number().min(36).max(43).optional(),
  isActive: z.boolean().optional(),
});

const telemetrySchema = z.object({
  apiKey: z.string().optional(),
  heartRate: z.coerce.number().int().min(20).max(250).optional().nullable(),
  bpm: z.coerce.number().int().min(20).max(250).optional().nullable(),
  spo2: z.coerce.number().int().min(50).max(100).optional().nullable(),
  skinTemp: z.coerce.number().min(25).max(45).optional().nullable(),
  temperature: z.coerce.number().min(25).max(45).optional().nullable(),
  steps: z.coerce.number().int().min(0).max(500000).optional().nullable(),
  sleepMinutes: z.coerce.number().int().min(0).max(1440).optional().nullable(),
  hrv: z.coerce.number().int().min(0).max(500).optional().nullable(),
  stressLevel: z.coerce.number().int().min(0).max(100).optional().nullable(),
  battery: z.coerce.number().int().min(0).max(100).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  accuracy: z.coerce.number().min(0).max(50000).optional().nullable(),
  sosTriggered: z.boolean().optional(),
  panic: z.boolean().optional(),
  fallDetected: z.boolean().optional(),
  recordedAt: z.string().datetime().optional().nullable(),
});

const sosTriggerSchema = z.object({
  apiKey: z.string().optional(),
  heartRate: z.coerce.number().int().min(20).max(250).optional().nullable(),
  spo2: z.coerce.number().int().min(50).max(100).optional().nullable(),
  skinTemp: z.coerce.number().min(25).max(45).optional().nullable(),
  battery: z.coerce.number().int().min(0).max(100).optional().nullable(),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  accuracy: z.coerce.number().min(0).max(50000).optional().nullable(),
  fallDetected: z.boolean().optional(),
  reason: z.string().max(200).optional(),
});

function buildEndpointManifest(req: Request) {
  const proto = req.header('x-forwarded-proto') || req.protocol || 'https';
  const host = req.header('x-forwarded-host') || req.get('host') || 'localhost:3001';
  const baseUrl = `${proto}://${host}/api/wristband`;
  return {
    baseUrl,
    ping: `${baseUrl}/ping`,
    telemetry: `${baseUrl}/telemetry`,
    sos: `${baseUrl}/sos`,
    latest: `${baseUrl}/latest`,
    authHeader: 'X-Sakhi-Band-Key',
  };
}

async function resolveSlotForCaller(req: Request, explicitOwnerKey?: string) {
  const rawBandKey = extractBandKeyFromRequest(req);
  if (rawBandKey) {
    return resolveSlotByApiKey(rawBandKey);
  }

  const userId = req.user?.id;
  if (userId) {
    const slot = await prisma.wristbandSlot.findFirst({
      where: { userId, isActive: true, revokedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (slot) return slot;
  }

  const ownerKey = userId || explicitOwnerKey?.trim();
  if (ownerKey) {
    const slot = await prisma.wristbandSlot.findFirst({
      where: { ownerKey, isActive: true, revokedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (slot) return slot;
  }

  return null;
}

// 1. Get current wristband API slot + latest readings
router.get(
  '/slot',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const queryOwner = typeof req.query.ownerKey === 'string' ? req.query.ownerKey : undefined;
    const slot = await resolveSlotForCaller(req, queryOwner);

    if (!slot) {
      return res.json({
        connected: false,
        slot: null,
        latest: null,
        history: [],
        endpoints: buildEndpointManifest(req),
      });
    }

    const historyRows = await prisma.wristbandTelemetry.findMany({
      where: { slotId: slot.id },
      orderBy: { recordedAt: 'desc' },
      take: 20,
    });

    const history = historyRows.map(serializeTelemetry);
    res.json({
      connected: Boolean(slot.lastSeenAt),
      slot: serializeSlot(slot),
      latest: history[0] || null,
      history,
      endpoints: buildEndpointManifest(req),
    });
  })
);

// 2. Provision / Rotate a dedicated Wristband API Slot & Key
router.post(
  '/slot',
  optionalAuth,
  validateBody(createSlotSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof createSlotSchema>;
    const userId = req.user?.id ?? null;
    const ownerKey = userId || body.ownerKey;

    if (!ownerKey) {
      throw new AppError(401, 'OWNER_REQUIRED', 'Sign in or provide an ownerKey to provision a wristband slot.');
    }

    if (body.rotate) {
      await prisma.wristbandSlot.updateMany({
        where: userId
          ? { OR: [{ userId }, { ownerKey }], isActive: true, revokedAt: null }
          : { ownerKey, isActive: true, revokedAt: null },
        data: { isActive: false, revokedAt: new Date() },
      });
    }

    const { apiKey, apiKeyHash, apiKeyPrefix } = generateBandApiKey();

    const slot = await prisma.wristbandSlot.create({
      data: {
        userId,
        ownerKey,
        deviceName: body.deviceName,
        deviceId: body.deviceId ?? null,
        apiKeyHash,
        apiKeyPrefix,
        autoSosEnabled: body.autoSosEnabled,
        hrHighThreshold: body.hrHighThreshold,
        hrLowThreshold: body.hrLowThreshold,
        spo2LowThreshold: body.spo2LowThreshold,
        tempHighThreshold: body.tempHighThreshold,
        isActive: true,
      },
    });

    res.status(201).json({
      slot: serializeSlot(slot),
      apiKey,
      endpoints: buildEndpointManifest(req),
    });
  })
);

// 3. Update Wristband Slot configuration & thresholds
router.patch(
  '/slot',
  optionalAuth,
  validateBody(updateSlotSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof updateSlotSchema>;
    const slot = await resolveSlotForCaller(req, body.ownerKey);
    if (!slot) {
      throw new AppError(404, 'SLOT_NOT_FOUND', 'No active wristband API slot found.');
    }

    const updated = await prisma.wristbandSlot.update({
      where: { id: slot.id },
      data: {
        ...(body.deviceName !== undefined ? { deviceName: body.deviceName } : {}),
        ...(body.deviceId !== undefined ? { deviceId: body.deviceId } : {}),
        ...(body.autoSosEnabled !== undefined ? { autoSosEnabled: body.autoSosEnabled } : {}),
        ...(body.hrHighThreshold !== undefined ? { hrHighThreshold: body.hrHighThreshold } : {}),
        ...(body.hrLowThreshold !== undefined ? { hrLowThreshold: body.hrLowThreshold } : {}),
        ...(body.spo2LowThreshold !== undefined ? { spo2LowThreshold: body.spo2LowThreshold } : {}),
        ...(body.tempHighThreshold !== undefined ? { tempHighThreshold: body.tempHighThreshold } : {}),
        ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      },
    });

    res.json({
      slot: serializeSlot(updated),
      endpoints: buildEndpointManifest(req),
    });
  })
);

// 4. Revoke / Disconnect Wristband API Slot
router.delete(
  '/slot',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const queryOwner = typeof req.query.ownerKey === 'string' ? req.query.ownerKey : undefined;
    const slot = await resolveSlotForCaller(req, queryOwner);
    if (!slot) {
      return res.json({ ok: true, revoked: false });
    }

    await prisma.wristbandSlot.update({
      where: { id: slot.id },
      data: { isActive: false, revokedAt: new Date() },
    });

    res.json({ ok: true, revoked: true });
  })
);

// 5. Dedicated Hardware Handshake / Ping Endpoint (Wristband Firmware calls this on boot)
router.get(
  ['/ping', '/slot/status'],
  asyncHandler(async (req: Request, res: Response) => {
    const rawBandKey = extractBandKeyFromRequest(req);
    if (!rawBandKey) {
      throw new AppError(401, 'WRISTBAND_KEY_REQUIRED', 'Missing X-Sakhi-Band-Key header or apiKey query.');
    }

    const slot = await resolveSlotByApiKey(rawBandKey);
    const updated = await prisma.wristbandSlot.update({
      where: { id: slot.id },
      data: { lastSeenAt: new Date() },
    });

    res.json({
      ok: true,
      connected: true,
      deviceName: updated.deviceName,
      slotId: updated.id,
      serverTime: new Date().toISOString(),
      rules: {
        autoSosEnabled: updated.autoSosEnabled,
        hrHighThreshold: updated.hrHighThreshold,
        hrLowThreshold: updated.hrLowThreshold,
        spo2LowThreshold: updated.spo2LowThreshold,
        tempHighThreshold: updated.tempHighThreshold,
      },
    });
  })
);

// 6. Dedicated Hardware Telemetry Ingestion Slot
router.post(
  '/telemetry',
  optionalAuth,
  validateBody(telemetrySchema),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof telemetrySchema>;
    const rawBandKey = extractBandKeyFromRequest(req);
    const slot = rawBandKey
      ? await resolveSlotByApiKey(rawBandKey)
      : await resolveSlotForCaller(req);

    if (!slot) {
      throw new AppError(401, 'INVALID_WRISTBAND_KEY', 'Provide X-Sakhi-Band-Key header or provision an active wristband slot.');
    }

    const result = await recordWristbandTelemetry(slot, {
      heartRate: body.heartRate ?? body.bpm ?? null,
      spo2: body.spo2 ?? null,
      skinTemp: body.skinTemp ?? body.temperature ?? null,
      steps: body.steps ?? null,
      sleepMinutes: body.sleepMinutes ?? null,
      hrv: body.hrv ?? null,
      stressLevel: body.stressLevel ?? null,
      battery: body.battery ?? null,
      latitude: body.latitude ?? null,
      longitude: body.longitude ?? null,
      accuracy: body.accuracy ?? null,
      sosTriggered: Boolean(body.sosTriggered ?? body.panic),
      fallDetected: Boolean(body.fallDetected),
      recordedAt: body.recordedAt ?? null,
    });

    res.status(202).json({
      ok: true,
      slotId: slot.id,
      deviceName: slot.deviceName,
      ...result,
    });
  })
);

// 7. Dedicated 1-Tap Hardware SOS Panic Endpoint from Wristband
router.post(
  '/sos',
  optionalAuth,
  validateBody(sosTriggerSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const body = req.body as z.infer<typeof sosTriggerSchema>;
    const rawBandKey = extractBandKeyFromRequest(req);
    const slot = rawBandKey
      ? await resolveSlotByApiKey(rawBandKey)
      : await resolveSlotForCaller(req);

    if (!slot) {
      throw new AppError(401, 'INVALID_WRISTBAND_KEY', 'Provide X-Sakhi-Band-Key header or provision an active wristband slot.');
    }

    const result = await recordWristbandTelemetry(slot, {
      heartRate: body.heartRate ?? null,
      spo2: body.spo2 ?? null,
      skinTemp: body.skinTemp ?? null,
      battery: body.battery ?? null,
      latitude: body.latitude ?? null,
      longitude: body.longitude ?? null,
      accuracy: body.accuracy ?? null,
      sosTriggered: true,
      fallDetected: Boolean(body.fallDetected),
    });

    res.status(201).json({
      ok: true,
      sosActivated: true,
      reason: body.reason || 'hardware_panic_button',
      slotId: slot.id,
      deviceName: slot.deviceName,
      ...result,
    });
  })
);

// 8. Fetch Latest Wristband Vitals & History
router.get(
  '/latest',
  optionalAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const queryOwner = typeof req.query.ownerKey === 'string' ? req.query.ownerKey : undefined;
    const slot = await resolveSlotForCaller(req, queryOwner);
    if (!slot) {
      return res.json({ connected: false, latest: null, history: [] });
    }

    const limitParam = Math.min(Math.max(Number(req.query.limit) || 15, 1), 50);
    const rows = await prisma.wristbandTelemetry.findMany({
      where: { slotId: slot.id },
      orderBy: { recordedAt: 'desc' },
      take: limitParam,
    });

    const history = rows.map(serializeTelemetry);
    res.json({
      connected: Boolean(slot.lastSeenAt),
      deviceName: slot.deviceName,
      lastSeenAt: slot.lastSeenAt,
      latest: history[0] || null,
      history,
    });
  })
);

export default router;

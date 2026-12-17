import { randomBytes } from 'node:crypto';
import type { Request } from 'express';
import { hashToken } from '../../lib/crypto.js';
import { toDateOnly } from '../../lib/dates.js';
import { AppError } from '../../lib/errors.js';
import { prisma } from '../../lib/prisma.js';

export interface TelemetryInput {
  heartRate?: number | null;
  spo2?: number | null;
  skinTemp?: number | null;
  steps?: number | null;
  sleepMinutes?: number | null;
  hrv?: number | null;
  stressLevel?: number | null;
  battery?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  sosTriggered?: boolean;
  fallDetected?: boolean;
  recordedAt?: string | null;
}

export function generateBandApiKey(): { apiKey: string; apiKeyHash: string; apiKeyPrefix: string } {
  const apiKey = `sk_band_${randomBytes(24).toString('hex')}`;
  return {
    apiKey,
    apiKeyHash: hashToken(apiKey),
    apiKeyPrefix: `${apiKey.slice(0, 16)}...`,
  };
}

export function extractBandKeyFromRequest(req: Request): string | null {
  const headerKey = req.header('x-sakhi-band-key')?.trim();
  if (headerKey) return headerKey;

  const authHeader = req.header('authorization')?.trim();
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token.startsWith('sk_band_')) return token;
  }

  const queryKey = typeof req.query.apiKey === 'string' ? req.query.apiKey.trim() : '';
  if (queryKey) return queryKey;

  const bodyKey =
    req.body && typeof req.body === 'object' && typeof (req.body as any).apiKey === 'string'
      ? (req.body as any).apiKey.trim()
      : '';
  if (bodyKey) return bodyKey;

  return null;
}

export async function resolveSlotByApiKey(rawKey: string) {
  if (!rawKey || !rawKey.startsWith('sk_band_')) {
    throw new AppError(401, 'INVALID_WRISTBAND_KEY', 'Provide a valid Sakhi wristband API key (sk_band_...).');
  }

  const slot = await prisma.wristbandSlot.findUnique({
    where: { apiKeyHash: hashToken(rawKey) },
  });

  if (!slot || !slot.isActive || slot.revokedAt) {
    throw new AppError(401, 'WRISTBAND_SLOT_REVOKED', 'Wristband API key is inactive or revoked.');
  }

  return slot;
}

export function evaluateTelemetryRisk(
  slot: {
    hrHighThreshold: number;
    hrLowThreshold: number;
    spo2LowThreshold: number;
    tempHighThreshold: number;
    autoSosEnabled: boolean;
  },
  input: TelemetryInput
): {
  riskLevel: 'normal' | 'elevated' | 'critical';
  alerts: string[];
  shouldEscalateSos: boolean;
} {
  const alerts: string[] = [];
  let riskLevel: 'normal' | 'elevated' | 'critical' = 'normal';
  let shouldEscalateSos = false;

  if (input.sosTriggered) {
    alerts.push('Wristband hardware SOS panic button triggered');
    riskLevel = 'critical';
    shouldEscalateSos = true;
  }

  if (input.fallDetected) {
    alerts.push('Wristband impact/fall event detected');
    riskLevel = 'critical';
    if (slot.autoSosEnabled) shouldEscalateSos = true;
  }

  if (typeof input.heartRate === 'number') {
    if (input.heartRate >= slot.hrHighThreshold) {
      alerts.push(`High heart rate detected (${input.heartRate} bpm >= ${slot.hrHighThreshold} bpm)`);
      riskLevel = riskLevel === 'critical' ? 'critical' : 'elevated';
      if (input.heartRate >= slot.hrHighThreshold + 25) {
        riskLevel = 'critical';
        if (slot.autoSosEnabled) shouldEscalateSos = true;
      }
    } else if (input.heartRate <= slot.hrLowThreshold) {
      alerts.push(`Low heart rate detected (${input.heartRate} bpm <= ${slot.hrLowThreshold} bpm)`);
      riskLevel = riskLevel === 'critical' ? 'critical' : 'elevated';
    }
  }

  if (typeof input.spo2 === 'number' && input.spo2 < slot.spo2LowThreshold) {
    alerts.push(`Low blood oxygen SpO2 (${input.spo2}% < ${slot.spo2LowThreshold}%)`);
    riskLevel = input.spo2 <= 88 ? 'critical' : riskLevel === 'critical' ? 'critical' : 'elevated';
    if (input.spo2 <= 88 && slot.autoSosEnabled) shouldEscalateSos = true;
  }

  if (typeof input.skinTemp === 'number' && input.skinTemp >= slot.tempHighThreshold) {
    alerts.push(`Elevated skin temperature (${input.skinTemp.toFixed(1)}°C >= ${slot.tempHighThreshold.toFixed(1)}°C)`);
    if (riskLevel === 'normal') riskLevel = 'elevated';
  }

  return { riskLevel, alerts, shouldEscalateSos };
}

export async function recordWristbandTelemetry(slot: any, input: TelemetryInput) {
  const assessment = evaluateTelemetryRisk(slot, input);
  const recordedAt = input.recordedAt ? new Date(input.recordedAt) : new Date();

  const reading = await prisma.wristbandTelemetry.create({
    data: {
      slotId: slot.id,
      heartRate: input.heartRate ?? null,
      spo2: input.spo2 ?? null,
      skinTemp: input.skinTemp ?? null,
      steps: input.steps ?? null,
      sleepMinutes: input.sleepMinutes ?? null,
      hrv: input.hrv ?? null,
      stressLevel: input.stressLevel ?? null,
      battery: input.battery ?? null,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      accuracy: input.accuracy ?? null,
      sosTriggered: Boolean(input.sosTriggered),
      fallDetected: Boolean(input.fallDetected),
      riskLevel: assessment.riskLevel,
      alertsJson: JSON.stringify(assessment.alerts),
      rawPayload: JSON.stringify(input).slice(0, 4000),
      recordedAt,
    },
  });

  await prisma.wristbandSlot.update({
    where: { id: slot.id },
    data: { lastSeenAt: new Date() },
  });

  // Sync summarized metrics to WearableDailySummary when userId is linked
  if (slot.userId && (input.steps != null || input.sleepMinutes != null || input.heartRate != null)) {
    const todayDate = toDateOnly(recordedAt.toISOString().slice(0, 10));
    await prisma.wearableDailySummary
      .upsert({
        where: {
          userId_provider_date: {
            userId: slot.userId,
            provider: 'sakhi-wristband',
            date: todayDate,
          },
        },
        create: {
          userId: slot.userId,
          provider: 'sakhi-wristband',
          date: todayDate,
          steps: input.steps ?? null,
          sleepMinutes: input.sleepMinutes ?? null,
          restingHeartRate: input.heartRate ?? null,
          sourceUpdatedAt: recordedAt,
        },
        update: {
          ...(input.steps != null ? { steps: input.steps } : {}),
          ...(input.sleepMinutes != null ? { sleepMinutes: input.sleepMinutes } : {}),
          ...(input.heartRate != null ? { restingHeartRate: input.heartRate } : {}),
          sourceUpdatedAt: recordedAt,
        },
      })
      .catch((err: unknown) => {
        console.warn('[Wristband] Non-critical summary sync error:', err);
      });
  }

  let sosDispatch: {
    triggered: boolean;
    liveSessionId?: string;
    shareToken?: string;
    contactsCount?: number;
  } = { triggered: false };

  if (assessment.shouldEscalateSos) {
    sosDispatch.triggered = true;
    if (slot.userId) {
      const contactsCount = await prisma.emergencyContact.count({
        where: { userId: slot.userId },
      });
      sosDispatch.contactsCount = contactsCount;

      const existingSession = await prisma.liveLocationSession.findFirst({
        where: {
          userId: slot.userId,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
      });

      if (existingSession) {
        await prisma.liveLocationSession.update({
          where: { id: existingSession.id },
          data: {
            ...(typeof input.latitude === 'number' ? { latitude: input.latitude } : {}),
            ...(typeof input.longitude === 'number' ? { longitude: input.longitude } : {}),
            ...(typeof input.accuracy === 'number' ? { accuracy: input.accuracy } : {}),
            lastUpdatedAt: new Date(),
          },
        });
        sosDispatch.liveSessionId = existingSession.id;
        sosDispatch.shareToken = existingSession.shareToken;
      } else {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 24);
        const created = await prisma.liveLocationSession.create({
          data: {
            userId: slot.userId,
            shareToken: randomBytes(32).toString('base64url'),
            isActive: true,
            latitude: input.latitude ?? null,
            longitude: input.longitude ?? null,
            accuracy: input.accuracy ?? null,
            lastUpdatedAt: new Date(),
            expiresAt,
          },
        });
        sosDispatch.liveSessionId = created.id;
        sosDispatch.shareToken = created.shareToken;
      }
    }
  }

  return {
    reading: serializeTelemetry(reading),
    assessment,
    sosDispatch,
  };
}

export function serializeSlot(slot: any) {
  return {
    id: slot.id,
    ownerKey: slot.ownerKey,
    userId: slot.userId,
    deviceName: slot.deviceName,
    deviceId: slot.deviceId,
    apiKeyPrefix: slot.apiKeyPrefix,
    autoSosEnabled: slot.autoSosEnabled,
    hrHighThreshold: slot.hrHighThreshold,
    hrLowThreshold: slot.hrLowThreshold,
    spo2LowThreshold: slot.spo2LowThreshold,
    tempHighThreshold: slot.tempHighThreshold,
    isActive: slot.isActive,
    lastSeenAt: slot.lastSeenAt,
    createdAt: slot.createdAt,
    updatedAt: slot.updatedAt,
  };
}

export function serializeTelemetry(row: any) {
  let alerts: string[] = [];
  try {
    alerts = JSON.parse(row.alertsJson || '[]');
  } catch {
    alerts = [];
  }

  return {
    id: row.id,
    slotId: row.slotId,
    heartRate: row.heartRate,
    spo2: row.spo2,
    skinTemp: row.skinTemp,
    steps: row.steps,
    sleepMinutes: row.sleepMinutes,
    hrv: row.hrv,
    stressLevel: row.stressLevel,
    battery: row.battery,
    latitude: row.latitude,
    longitude: row.longitude,
    accuracy: row.accuracy,
    sosTriggered: row.sosTriggered,
    fallDetected: row.fallDetected,
    riskLevel: row.riskLevel,
    alerts,
    recordedAt: row.recordedAt,
  };
}

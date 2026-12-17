/**
 * Realtime Health Sync Service
 * Fetches live wristband vitals & wearable daily summaries from Prisma.
 */

import { prisma } from '../../lib/prisma.js';

export const wearableHealthService = {
  async getLatest(userId: string) {
    if (!userId) {
      return { connected: false, metrics: null, timestamp: new Date().toISOString() };
    }

    try {
      const slot = await prisma.wristbandSlot.findFirst({
        where: {
          OR: [{ userId }, { ownerKey: userId }],
          isActive: true,
          revokedAt: null,
        },
        include: {
          telemetry: {
            orderBy: { recordedAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { lastSeenAt: 'desc' },
      });

      const latest = slot?.telemetry?.[0];
      if (slot && latest) {
        return {
          connected: true,
          deviceName: slot.deviceName,
          metrics: {
            heartRate: latest.heartRate,
            spo2: latest.spo2,
            skinTemp: latest.skinTemp,
            steps: latest.steps,
            sleepMinutes: latest.sleepMinutes,
            hrv: latest.hrv,
            stressLevel: latest.stressLevel,
            battery: latest.battery,
            sosTriggered: latest.sosTriggered,
            fallDetected: latest.fallDetected,
          },
          timestamp: latest.recordedAt.toISOString(),
        };
      }

      const summary = await prisma.wearableDailySummary.findFirst({
        where: { userId },
        orderBy: { date: 'desc' },
      });

      if (summary) {
        return {
          connected: true,
          deviceName: summary.provider,
          metrics: {
            heartRate: summary.restingHeartRate,
            steps: summary.steps,
            sleepMinutes: summary.sleepMinutes,
          },
          timestamp: (summary.sourceUpdatedAt || summary.date).toISOString(),
        };
      }
    } catch (error) {
      console.warn('[WearableSync] Failed to query wristband telemetry:', error);
    }

    return {
      connected: false,
      metrics: null,
      timestamp: new Date().toISOString(),
    };
  },
};

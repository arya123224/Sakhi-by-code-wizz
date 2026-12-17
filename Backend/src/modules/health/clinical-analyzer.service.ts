/**
 * Clinical Analyzer Service for Sakhi Wristband & Wearable Vitals
 */

export const clinicalAnalyzerService = {
  analyzeClinical(snapshot: any, _message: string, _history: any[]) {
    if (!snapshot?.connected || !snapshot?.metrics) {
      return {
        risk_level: 'normal',
        flags: [],
        emergency_alert: false,
        data_freshness: 'unavailable',
        vitals_summary: 'No vitals available',
      };
    }

    const m = snapshot.metrics;
    const flags: string[] = [];
    let riskLevel: 'normal' | 'elevated' | 'critical' = 'normal';

    if (m.sosTriggered) {
      flags.push('wristband_sos_panic');
      riskLevel = 'critical';
    }
    if (m.fallDetected) {
      flags.push('wristband_fall_detected');
      riskLevel = 'critical';
    }
    if (typeof m.heartRate === 'number') {
      if (m.heartRate >= 140 || m.heartRate <= 45) {
        flags.push(`abnormal_heart_rate_${m.heartRate}bpm`);
        riskLevel = riskLevel === 'critical' ? 'critical' : 'elevated';
      }
    }
    if (typeof m.spo2 === 'number' && m.spo2 < 92) {
      flags.push(`low_spo2_${m.spo2}pct`);
      riskLevel = m.spo2 <= 88 ? 'critical' : riskLevel === 'critical' ? 'critical' : 'elevated';
    }
    if (typeof m.skinTemp === 'number' && m.skinTemp >= 38.0) {
      flags.push(`elevated_temp_${m.skinTemp.toFixed(1)}C`);
      if (riskLevel === 'normal') riskLevel = 'elevated';
    }
    if (typeof m.sleepMinutes === 'number' && m.sleepMinutes > 0 && m.sleepMinutes < 330) {
      flags.push(`low_sleep_${Math.round((m.sleepMinutes / 60) * 10) / 10}h`);
    }

    const ageMinutes = snapshot.timestamp
      ? Math.round((Date.now() - new Date(snapshot.timestamp).getTime()) / 60000)
      : null;

    return {
      risk_level: riskLevel,
      flags,
      emergency_alert: Boolean(m.sosTriggered || m.fallDetected),
      data_freshness: ageMinutes !== null && ageMinutes <= 30 ? 'live' : 'recent',
      vitals_summary: [
        m.heartRate != null ? `HR ${m.heartRate} bpm` : null,
        m.spo2 != null ? `SpO2 ${m.spo2}%` : null,
        m.skinTemp != null ? `Skin Temp ${m.skinTemp}°C` : null,
        m.steps != null ? `Steps ${m.steps}` : null,
        m.sleepMinutes != null ? `Sleep ${(m.sleepMinutes / 60).toFixed(1)} hrs` : null,
      ]
        .filter(Boolean)
        .join(', '),
    };
  },

  formatWearableContext(snapshot: any, assessment: any) {
    if (!snapshot?.connected || !snapshot?.metrics) return '';
    return `[LIVE WRISTBAND TELEMETRY - ${snapshot.deviceName || 'Sakhi Band'} (${assessment.data_freshness})]: ${assessment.vitals_summary || 'Connected'}. Clinical Risk: ${assessment.risk_level}.${assessment.flags?.length ? ` Flags: ${assessment.flags.join(', ')}.` : ''}`;
  },
};

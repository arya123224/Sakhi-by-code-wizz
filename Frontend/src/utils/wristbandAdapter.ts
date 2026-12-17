export interface CustomWristbandEndpointOverrides {
  telemetry?: string;
  sos?: string;
  ping?: string;
  latest?: string;
}

export interface CustomApiConnection {
  id: string;
  label: string;
  endpointUrl: string;
  apiKey: string;
  createdAt: string;
}

export interface WristbandSlotConfig {
  id: string;
  ownerKey: string;
  deviceName: string;
  deviceId?: string;
  apiBaseUrl: string;
  apiKey: string;
  apiKeyPrefix: string;
  autoSosEnabled: boolean;
  hrHighThreshold: number;
  hrLowThreshold: number;
  spo2LowThreshold: number;
  tempHighThreshold: number;
  isActive: boolean;
  syncMode: 'backend-synced' | 'local-ready';
  lastSeenAt?: string | null;
  createdAt: string;
  customEndpoints?: CustomWristbandEndpointOverrides;
}

export interface WristbandTelemetryInput {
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

export interface WristbandTelemetryPoint extends WristbandTelemetryInput {
  id: string;
  slotId: string;
  riskLevel: 'normal' | 'elevated' | 'critical';
  alerts: string[];
  recordedAt: string;
}

export interface WristbandEndpoints {
  baseUrl: string;
  slot: string;
  ping: string;
  telemetry: string;
  sos: string;
  latest: string;
  authHeader: string;
}

export interface WristbandSosEvent {
  id: string;
  deviceName: string;
  reason: string;
  heartRate?: number | null;
  spo2?: number | null;
  skinTemp?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  triggeredAt: string;
  acknowledged: boolean;
}

export const WRISTBAND_SLOT_STORAGE_KEY = 'sakhi_wristband_slot';
export const WRISTBAND_HISTORY_STORAGE_KEY = 'sakhi_wristband_telemetry';
export const WRISTBAND_SOS_STORAGE_KEY = 'sakhi_wristband_sos_alert';
export const WRISTBAND_CUSTOM_APIS_KEY = 'sakhi_wristband_custom_apis';
export const REST_WEARABLE_CONFIG_KEY = 'sakhi_rest_wearable_config';

export interface RestWearableConfig {
  endpointUrl: string;
  apiKey?: string;
  connected: boolean;
  lastSyncedAt?: string | null;
  spo2?: number | null;
  steps?: number | null;
  calories?: number | null;
  streak?: number | null;
  heartRate?: number | null;
}

export function loadRestWearableConfig(): RestWearableConfig {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(REST_WEARABLE_CONFIG_KEY);
      if (raw) {
        return JSON.parse(raw) as RestWearableConfig;
      }
    }
  } catch {
    // Ignore storage issues
  }
  return {
    endpointUrl: '',
    apiKey: '',
    connected: false,
    lastSyncedAt: null,
    spo2: null,
    steps: null,
    calories: null,
    streak: null,
    heartRate: null,
  };
}

export function saveRestWearableConfig(config: RestWearableConfig): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(REST_WEARABLE_CONFIG_KEY, JSON.stringify(config));
      window.dispatchEvent(new CustomEvent('sakhi-wristband-update'));
    }
  } catch {
    // Ignore storage issues
  }
}

export function parseWearableFitnessPayload(payload: any): {
  spo2: number | null;
  steps: number | null;
  calories: number | null;
  streak: number | null;
  heartRate: number | null;
  skinTemp: number | null;
  sleepMinutes: number | null;
} {
  const candidates = [
    payload,
    payload?.data,
    payload?.fitness,
    payload?.metrics,
    payload?.latest,
    payload?.reading,
    payload?.summary,
    payload?.data?.fitness,
    payload?.data?.metrics,
    payload?.data?.latest,
    payload?.data?.reading,
    Array.isArray(payload?.history) ? payload.history[0] : null,
  ].filter((obj) => obj && typeof obj === 'object');

  const pickNumber = (...keys: string[]): number | null => {
    for (const source of candidates) {
      for (const k of keys) {
        const val = source[k];
        if (typeof val === 'number' && Number.isFinite(val)) return val;
        if (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val))) {
          return Number(val);
        }
      }
    }
    return null;
  };

  return {
    spo2: pickNumber('spo2', 'spo2Level', 'spO2', 'oxygen', 'bloodOxygen'),
    steps: pickNumber('steps', 'totalSteps', 'stepsCount', 'stepCount', 'total_steps'),
    calories: pickNumber('calories', 'caloriesBurned', 'kcal', 'activeCalories', 'calories_burned'),
    streak: pickNumber('streak', 'dayStreak', 'day_streak'),
    heartRate: pickNumber('heartRate', 'heart_rate', 'bpm', 'pulse', 'restingHeartRate'),
    skinTemp: pickNumber('skinTemp', 'skin_temp', 'temperature', 'temp'),
    sleepMinutes: pickNumber('sleepMinutes', 'sleep_minutes', 'sleep'),
  };
}

export async function fetchRestWearableFitness(endpointUrl: string, apiKey?: string) {
  const trimmedUrl = endpointUrl.trim();
  if (!trimmedUrl) {
    throw new Error('Enter a valid REST API URL to connect.');
  }

  const headers: Record<string, string> = {};
  if (apiKey && apiKey.trim()) {
    const token = apiKey.trim();
    headers['X-Sakhi-Band-Key'] = token;
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }

  const response = await fetch(trimmedUrl, {
    method: 'GET',
    ...(Object.keys(headers).length > 0 ? { headers } : {}),
  });

  if (!response.ok) {
    throw new Error(`API returned HTTP ${response.status}`);
  }

  const data = await response.json();
  const parsed = parseWearableFitnessPayload(data);
  const nowIso = new Date().toISOString();

  // Also sync any valid vitals into the shared Sakhi wristband telemetry history for Dr. Maya
  if (parsed.heartRate !== null || parsed.spo2 !== null || parsed.steps !== null || parsed.skinTemp !== null) {
    const currentSlot = loadSavedWristbandSlot();
    const historyPoint: WristbandTelemetryPoint = {
      id: `rest_${Date.now()}`,
      slotId: currentSlot?.id || 'rest-api-slot',
      heartRate: parsed.heartRate,
      spo2: parsed.spo2,
      skinTemp: parsed.skinTemp,
      steps: parsed.steps,
      sleepMinutes: parsed.sleepMinutes,
      riskLevel: 'normal',
      alerts: [],
      recordedAt: nowIso,
    };
    saveWristbandHistory([historyPoint, ...loadWristbandHistory()]);
  }

  return {
    ...parsed,
    syncedAt: nowIso,
  };
}

function readEnvApiUrl(): string {
  try {
    const env = (import.meta as any)?.env;
    if (env && typeof env.VITE_API_URL === 'string' && env.VITE_API_URL.trim()) {
      return env.VITE_API_URL.trim();
    }
  } catch {
    // Ignore outside Vite runtime (e.g., unit tests)
  }
  return '';
}

export function resolveWristbandApiBase(customBase?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location ? window.location.origin : 'https://sakhi-by-code-wizz-e5f9cy.amplify.app';
  const raw = (customBase ?? readEnvApiUrl()).trim();

  if (!raw) {
    return `${origin.replace(/\/$/, '')}/api/wristband`;
  }

  const normalized = raw.replace(/\/$/, '');
  if (normalized.endsWith('/api/wristband')) {
    return normalized.startsWith('http') ? normalized : `${origin}${normalized.startsWith('/') ? '' : '/'}${normalized}`;
  }
  if (normalized.endsWith('/api')) {
    return normalized.startsWith('http')
      ? `${normalized}/wristband`
      : `${origin}${normalized.startsWith('/') ? '' : '/'}${normalized}/wristband`;
  }
  if (normalized.startsWith('/')) {
    return `${origin}${normalized}/wristband`;
  }
  return `${normalized}/api/wristband`;
}

export function buildWristbandEndpoints(
  apiBaseUrl?: string,
  overrides?: CustomWristbandEndpointOverrides
): WristbandEndpoints {
  const baseUrl = resolveWristbandApiBase(apiBaseUrl);
  return {
    baseUrl,
    slot: `${baseUrl}/slot`,
    ping: overrides?.ping?.trim() || `${baseUrl}/ping`,
    telemetry: overrides?.telemetry?.trim() || `${baseUrl}/telemetry`,
    sos: overrides?.sos?.trim() || `${baseUrl}/sos`,
    latest: overrides?.latest?.trim() || `${baseUrl}/latest`,
    authHeader: 'X-Sakhi-Band-Key',
  };
}

export function generateLocalBandKey(): string {
  const bytes = new Uint8Array(24);
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `sk_band_${hex}`;
}

export function evaluateBandTelemetry(
  slot: Pick<
    WristbandSlotConfig,
    'hrHighThreshold' | 'hrLowThreshold' | 'spo2LowThreshold' | 'tempHighThreshold' | 'autoSosEnabled'
  >,
  input: WristbandTelemetryInput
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
      alerts.push(`High heart rate (${input.heartRate} bpm >= ${slot.hrHighThreshold} bpm)`);
      riskLevel = riskLevel === 'critical' ? 'critical' : 'elevated';
      if (input.heartRate >= slot.hrHighThreshold + 25) {
        riskLevel = 'critical';
        if (slot.autoSosEnabled) shouldEscalateSos = true;
      }
    } else if (input.heartRate <= slot.hrLowThreshold) {
      alerts.push(`Low heart rate (${input.heartRate} bpm <= ${slot.hrLowThreshold} bpm)`);
      riskLevel = riskLevel === 'critical' ? 'critical' : 'elevated';
    }
  }

  if (typeof input.spo2 === 'number' && input.spo2 < slot.spo2LowThreshold) {
    alerts.push(`Low SpO2 (${input.spo2}% < ${slot.spo2LowThreshold}%)`);
    riskLevel = input.spo2 <= 88 ? 'critical' : riskLevel === 'critical' ? 'critical' : 'elevated';
    if (input.spo2 <= 88 && slot.autoSosEnabled) shouldEscalateSos = true;
  }

  if (typeof input.skinTemp === 'number' && input.skinTemp >= slot.tempHighThreshold) {
    alerts.push(`Elevated skin temp (${input.skinTemp.toFixed(1)}°C >= ${slot.tempHighThreshold.toFixed(1)}°C)`);
    if (riskLevel === 'normal') riskLevel = 'elevated';
  }

  return { riskLevel, alerts, shouldEscalateSos };
}

export function loadSavedWristbandSlot(): WristbandSlotConfig | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(WRISTBAND_SLOT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WristbandSlotConfig;
  } catch {
    return null;
  }
}

export function saveWristbandSlot(slot: WristbandSlotConfig | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!slot) {
      window.localStorage.removeItem(WRISTBAND_SLOT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(WRISTBAND_SLOT_STORAGE_KEY, JSON.stringify(slot));
    }
    window.dispatchEvent(new CustomEvent('sakhi-wristband-update'));
  } catch {
    // Ignore storage issues
  }
}

export function loadWristbandHistory(): WristbandTelemetryPoint[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(WRISTBAND_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWristbandHistory(history: WristbandTelemetryPoint[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(WRISTBAND_HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 30)));
    window.dispatchEvent(new CustomEvent('sakhi-wristband-update'));
  } catch {
    // Ignore storage issues
  }
}

export function loadPendingBandSos(): WristbandSosEvent | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(WRISTBAND_SOS_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as WristbandSosEvent;
  } catch {
    return null;
  }
}

export function savePendingBandSos(event: WristbandSosEvent | null): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (!event) {
      window.localStorage.removeItem(WRISTBAND_SOS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(WRISTBAND_SOS_STORAGE_KEY, JSON.stringify(event));
    }
    window.dispatchEvent(new CustomEvent('sakhi-wristband-sos', { detail: event }));
  } catch {
    // Ignore storage issues
  }
}

export function loadCustomApis(): CustomApiConnection[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(WRISTBAND_CUSTOM_APIS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomApis(items: CustomApiConnection[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(WRISTBAND_CUSTOM_APIS_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('sakhi-wristband-update'));
  } catch {
    // Ignore storage issues
  }
}

export function saveEditableWristbandConfig(params: {
  ownerKey: string;
  apiKey: string;
  apiBaseUrl?: string;
  deviceName?: string;
  deviceId?: string;
  customEndpoints?: CustomWristbandEndpointOverrides;
}): WristbandSlotConfig {
  const existing = loadSavedWristbandSlot();
  const trimmedKey = params.apiKey.trim();
  const nextSlot: WristbandSlotConfig = {
    id: existing?.id || `slot_${Date.now()}`,
    ownerKey: existing?.ownerKey || params.ownerKey,
    deviceName: params.deviceName?.trim() || existing?.deviceName || 'Sakhi Custom Wristband',
    deviceId: params.deviceId !== undefined ? params.deviceId.trim() || undefined : existing?.deviceId,
    apiBaseUrl: params.apiBaseUrl !== undefined ? params.apiBaseUrl.trim() : existing?.apiBaseUrl || '',
    apiKey: trimmedKey,
    apiKeyPrefix: trimmedKey.length > 16 ? `${trimmedKey.slice(0, 16)}...` : trimmedKey,
    autoSosEnabled: existing?.autoSosEnabled ?? true,
    hrHighThreshold: existing?.hrHighThreshold ?? 145,
    hrLowThreshold: existing?.hrLowThreshold ?? 45,
    spo2LowThreshold: existing?.spo2LowThreshold ?? 92,
    tempHighThreshold: existing?.tempHighThreshold ?? 38.2,
    isActive: true,
    syncMode: existing?.syncMode || 'local-ready',
    lastSeenAt: existing?.lastSeenAt || null,
    createdAt: existing?.createdAt || new Date().toISOString(),
    customEndpoints: params.customEndpoints !== undefined ? params.customEndpoints : existing?.customEndpoints,
  };
  saveWristbandSlot(nextSlot);
  return nextSlot;
}

export async function provisionWristbandSlot(params: {
  ownerKey: string;
  deviceName: string;
  deviceId?: string;
  apiBaseUrl?: string;
  autoSosEnabled?: boolean;
  hrHighThreshold?: number;
  hrLowThreshold?: number;
  spo2LowThreshold?: number;
  tempHighThreshold?: number;
}): Promise<WristbandSlotConfig> {
  const endpoints = buildWristbandEndpoints(params.apiBaseUrl);
  const payload = {
    ownerKey: params.ownerKey,
    deviceName: params.deviceName.trim() || 'Sakhi Safety & Wellness Band',
    deviceId: params.deviceId?.trim() || undefined,
    autoSosEnabled: params.autoSosEnabled ?? true,
    hrHighThreshold: params.hrHighThreshold ?? 145,
    hrLowThreshold: params.hrLowThreshold ?? 45,
    spo2LowThreshold: params.spo2LowThreshold ?? 92,
    tempHighThreshold: params.tempHighThreshold ?? 38.2,
    rotate: true,
  };

  try {
    const res = await fetch(endpoints.slot, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.slot && data?.apiKey) {
        const syncedSlot: WristbandSlotConfig = {
          ...data.slot,
          apiBaseUrl: params.apiBaseUrl || '',
          apiKey: data.apiKey,
          syncMode: 'backend-synced',
        };
        saveWristbandSlot(syncedSlot);
        return syncedSlot;
      }
    }
  } catch {
    // Static frontend or offline backend — fall back to deterministic local API slot
  }

  const localKey = generateLocalBandKey();
  const localSlot: WristbandSlotConfig = {
    id: `slot_${Date.now()}`,
    ownerKey: params.ownerKey,
    deviceName: payload.deviceName,
    deviceId: payload.deviceId,
    apiBaseUrl: params.apiBaseUrl || '',
    apiKey: localKey,
    apiKeyPrefix: `${localKey.slice(0, 16)}...`,
    autoSosEnabled: payload.autoSosEnabled,
    hrHighThreshold: payload.hrHighThreshold,
    hrLowThreshold: payload.hrLowThreshold,
    spo2LowThreshold: payload.spo2LowThreshold,
    tempHighThreshold: payload.tempHighThreshold,
    isActive: true,
    syncMode: 'local-ready',
    lastSeenAt: null,
    createdAt: new Date().toISOString(),
  };
  saveWristbandSlot(localSlot);
  return localSlot;
}

export async function pushWristbandTelemetry(
  slot: WristbandSlotConfig,
  input: WristbandTelemetryInput
): Promise<{
  reading: WristbandTelemetryPoint;
  sosEscalated: boolean;
  deliveredTo: 'backend' | 'local';
}> {
  const endpoints = buildWristbandEndpoints(slot.apiBaseUrl, slot.customEndpoints);
  const url = input.sosTriggered ? endpoints.sos : endpoints.telemetry;
  const evaluation = evaluateBandTelemetry(slot, input);
  const nowIso = input.recordedAt || new Date().toISOString();

  let backendReading: WristbandTelemetryPoint | null = null;
  let deliveredTo: 'backend' | 'local' = 'local';

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Sakhi-Band-Key': slot.apiKey,
      },
      body: JSON.stringify({ ...input, recordedAt: nowIso }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data?.reading) {
        backendReading = data.reading;
        deliveredTo = 'backend';
      }
    }
  } catch {
    // Offline/static fallback handled seamlessly below
  }

  const reading: WristbandTelemetryPoint = backendReading ?? {
    id: `wb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    slotId: slot.id,
    ...input,
    riskLevel: evaluation.riskLevel,
    alerts: evaluation.alerts,
    recordedAt: nowIso,
  };

  const nextHistory = [reading, ...loadWristbandHistory()].slice(0, 30);
  saveWristbandHistory(nextHistory);
  saveWristbandSlot({
    ...slot,
    lastSeenAt: nowIso,
    syncMode: deliveredTo === 'backend' ? 'backend-synced' : slot.syncMode,
  });

  if (evaluation.shouldEscalateSos) {
    savePendingBandSos({
      id: reading.id,
      deviceName: slot.deviceName,
      reason: evaluation.alerts.join(' • ') || 'Wristband SOS alert triggered',
      heartRate: reading.heartRate,
      spo2: reading.spo2,
      skinTemp: reading.skinTemp,
      latitude: reading.latitude,
      longitude: reading.longitude,
      triggeredAt: nowIso,
      acknowledged: false,
    });
  }

  return {
    reading,
    sosEscalated: evaluation.shouldEscalateSos,
    deliveredTo,
  };
}

export function formatWristbandContextForMaya(): string {
  const slot = loadSavedWristbandSlot();
  const history = loadWristbandHistory();
  const latest = history[0];
  if (!slot || !latest) return '';

  const parts = [
    latest.heartRate != null ? `Heart Rate ${latest.heartRate} bpm` : null,
    latest.spo2 != null ? `SpO2 ${latest.spo2}%` : null,
    latest.skinTemp != null ? `Skin Temp ${latest.skinTemp}°C` : null,
    latest.steps != null ? `Steps ${latest.steps}` : null,
    latest.sleepMinutes != null ? `Sleep ${(latest.sleepMinutes / 60).toFixed(1)} hrs` : null,
    latest.battery != null ? `Battery ${latest.battery}%` : null,
  ]
    .filter(Boolean)
    .join(', ');

  if (!parts) return '';
  return `[Connected Wristband "${slot.deviceName}" live vitals (${latest.riskLevel} risk): ${parts}]`;
}

export function buildEsp32Snippet(endpoints: WristbandEndpoints, apiKey: string): string {
  return `// ESP32 / Arduino -> Sakhi Dedicated Wristband API Slot
#include <WiFi.h>
#include <HTTPClient.h>

const char* SAKHI_TELEMETRY_URL = "${endpoints.telemetry}";
const char* SAKHI_SOS_URL       = "${endpoints.sos}";
const char* SAKHI_BAND_KEY      = "${apiKey}";

void sendBandTelemetry(int bpm, int spo2, float skinTempC, bool panicBtn) {
  if (WiFi.status() != WL_CONNECTED) return;
  HTTPClient http;
  http.begin(panicBtn ? SAKHI_SOS_URL : SAKHI_TELEMETRY_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Sakhi-Band-Key", SAKHI_BAND_KEY);

  String json = "{";
  json += "\\"heartRate\\":" + String(bpm) + ",";
  json += "\\"spo2\\":" + String(spo2) + ",";
  json += "\\"skinTemp\\":" + String(skinTempC, 1) + ",";
  json += "\\"sosTriggered\\":" + String(panicBtn ? "true" : "false");
  json += "}";

  int httpCode = http.POST(json);
  http.end();
}`;
}

export function buildCurlSnippet(endpoints: WristbandEndpoints, apiKey: string): string {
  return `# 1. Handshake / Ping Wristband Slot
curl -X GET "${endpoints.ping}" \\
  -H "X-Sakhi-Band-Key: ${apiKey}"

# 2. Stream Live Sensor Telemetry (HR, SpO2, Temp, Steps, Sleep)
curl -X POST "${endpoints.telemetry}" \\
  -H "Content-Type: application/json" \\
  -H "X-Sakhi-Band-Key: ${apiKey}" \\
  -d '{
    "heartRate": 78,
    "spo2": 98,
    "skinTemp": 36.7,
    "steps": 4820,
    "sleepMinutes": 435,
    "battery": 88
  }'

# 3. Hardware SOS Panic Button Trigger (with optional GPS)
curl -X POST "${endpoints.sos}" \\
  -H "Content-Type: application/json" \\
  -H "X-Sakhi-Band-Key: ${apiKey}" \\
  -d '{
    "heartRate": 148,
    "latitude": 20.2961,
    "longitude": 85.8245,
    "reason": "wristband_button_press"
  }'`;
}

export function buildPythonSnippet(endpoints: WristbandEndpoints, apiKey: string): string {
  return `# Python / Raspberry Pi / BLE Gateway -> Sakhi Wristband Slot
import requests

HEADERS = {
    "Content-Type": "application/json",
    "X-Sakhi-Band-Key": "${apiKey}",
}

# Stream live wristband vitals
res = requests.post(
    "${endpoints.telemetry}",
    headers=HEADERS,
    json={
        "heartRate": 76,
        "spo2": 99,
        "skinTemp": 36.6,
        "steps": 5400,
        "battery": 91,
        "sosTriggered": False,
    },
    timeout=10,
)
print(res.status_code, res.json())`;
}

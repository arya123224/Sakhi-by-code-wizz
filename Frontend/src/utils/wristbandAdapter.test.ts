import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCurlSnippet,
  buildEsp32Snippet,
  buildWristbandEndpoints,
  evaluateBandTelemetry,
  generateLocalBandKey,
  parseWearableFitnessPayload,
  resolveWristbandApiBase,
} from './wristbandAdapter.ts';

test('generateLocalBandKey generates prefixed cryptographic band tokens', () => {
  const k1 = generateLocalBandKey();
  const k2 = generateLocalBandKey();
  assert.ok(k1.startsWith('sk_band_'));
  assert.ok(k2.startsWith('sk_band_'));
  assert.notEqual(k1, k2);
  assert.equal(k1.length, 'sk_band_'.length + 48);
});

test('resolveWristbandApiBase and buildWristbandEndpoints normalize base URLs cleanly', () => {
  const base1 = resolveWristbandApiBase('https://api.sakhi.example.com/');
  assert.equal(base1, 'https://api.sakhi.example.com/api/wristband');

  const base2 = resolveWristbandApiBase('https://api.sakhi.example.com/api');
  assert.equal(base2, 'https://api.sakhi.example.com/api/wristband');

  const endpoints = buildWristbandEndpoints('https://api.sakhi.example.com');
  assert.equal(endpoints.telemetry, 'https://api.sakhi.example.com/api/wristband/telemetry');
  assert.equal(endpoints.sos, 'https://api.sakhi.example.com/api/wristband/sos');
  assert.equal(endpoints.ping, 'https://api.sakhi.example.com/api/wristband/ping');
  assert.equal(endpoints.authHeader, 'X-Sakhi-Band-Key');

  const overridden = buildWristbandEndpoints('https://api.sakhi.example.com', {
    telemetry: 'https://custom-band.example.com/push',
  });
  assert.equal(overridden.telemetry, 'https://custom-band.example.com/push');
  assert.equal(overridden.sos, 'https://api.sakhi.example.com/api/wristband/sos');
});

test('evaluateBandTelemetry detects normal, elevated, and critical SOS conditions', () => {
  const slot = {
    hrHighThreshold: 145,
    hrLowThreshold: 45,
    spo2LowThreshold: 92,
    tempHighThreshold: 38.2,
    autoSosEnabled: true,
  };

  const normal = evaluateBandTelemetry(slot, { heartRate: 74, spo2: 98, skinTemp: 36.6 });
  assert.equal(normal.riskLevel, 'normal');
  assert.equal(normal.shouldEscalateSos, false);
  assert.equal(normal.alerts.length, 0);

  const elevated = evaluateBandTelemetry(slot, { heartRate: 150, spo2: 95, skinTemp: 38.5 });
  assert.equal(elevated.riskLevel, 'elevated');
  assert.equal(elevated.shouldEscalateSos, false);
  assert.equal(elevated.alerts.length, 2);

  const panic = evaluateBandTelemetry(slot, { heartRate: 112, sosTriggered: true });
  assert.equal(panic.riskLevel, 'critical');
  assert.equal(panic.shouldEscalateSos, true);
  assert.ok(panic.alerts.some((a) => a.includes('SOS')));

  const criticalHypoxia = evaluateBandTelemetry(slot, { spo2: 86 });
  assert.equal(criticalHypoxia.riskLevel, 'critical');
  assert.equal(criticalHypoxia.shouldEscalateSos, true);
});

test('hardware code snippets embed exact endpoint URL and band API key', () => {
  const endpoints = buildWristbandEndpoints('https://api.sakhi.example.com');
  const key = 'sk_band_testtoken123';
  const esp32 = buildEsp32Snippet(endpoints, key);
  const curl = buildCurlSnippet(endpoints, key);

  assert.ok(esp32.includes(endpoints.telemetry));
  assert.ok(esp32.includes(key));
  assert.ok(curl.includes(endpoints.sos));
  assert.ok(curl.includes('X-Sakhi-Band-Key: sk_band_testtoken123'));
});

test('parseWearableFitnessPayload extracts nested and flat fitness REST API fields', () => {
  const flat = parseWearableFitnessPayload({
    spo2: 98,
    totalStepsCount: 2329,
    totalSteps: 2329,
    caloriesBurned: 93,
    dayStreak: 1,
    heartRate: 76,
  });
  assert.equal(flat.spo2, 98);
  assert.equal(flat.steps, 2329);
  assert.equal(flat.calories, 93);
  assert.equal(flat.streak, 1);
  assert.equal(flat.heartRate, 76);

  const nested = parseWearableFitnessPayload({
    data: { fitness: { stepCount: '5120', calories: '210', spo2Level: 97 } },
  });
  assert.equal(nested.steps, 5120);
  assert.equal(nested.calories, 210);
  assert.equal(nested.spo2, 97);
});

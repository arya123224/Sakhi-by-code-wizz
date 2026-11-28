import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeFairyAnchor,
  getFairyPixelSize,
  getWingCycleSeconds,
  stepFairyPhysics,
} from './fairyFlight';

test('getFairyPixelSize scales cleanly across presets', () => {
  assert.ok(getFairyPixelSize('tiny') < getFairyPixelSize('minimal'));
  assert.ok(getFairyPixelSize('minimal') < getFairyPixelSize('expressive'));
});

test('getWingCycleSeconds flutters faster when thinking or flying fast', () => {
  const idleCalm = getWingCycleSeconds('idle', 0);
  const thinkingFast = getWingCycleSeconds('thinking', 500);
  assert.ok(thinkingFast < idleCalm);
  assert.ok(thinkingFast >= 0.16);
});

test('computeFairyAnchor positions fairy left of right-aligned user bubble on desktop', () => {
  const anchor = computeFairyAnchor({
    mood: 'thinking',
    anchorRole: 'user',
    rect: { left: 720, top: 240, right: 1080, bottom: 300, width: 360, height: 60 },
    viewport: { width: 1440, height: 900 },
    fairySize: 52,
  });

  assert.equal(anchor.facing, 'right');
  assert.ok(anchor.x < 720, 'Fairy should sit outside left edge of user bubble');
  assert.ok(anchor.y >= 90 && anchor.y <= 800, 'Fairy should remain within vertical safe area');
});

test('computeFairyAnchor perches cleanly in open right sky on compact mobile viewport', () => {
  const anchor = computeFairyAnchor({
    mood: 'replying',
    anchorRole: 'assistant',
    rect: { left: 16, top: 180, right: 300, bottom: 260, width: 284, height: 80 },
    viewport: { width: 390, height: 844 },
    fairySize: 42,
  });

  assert.equal(anchor.facing, 'left');
  assert.ok(anchor.x > 300, 'Fairy should hover cleanly outside right edge of mobile assistant bubble');
  assert.ok(anchor.x <= 359, 'Fairy must not clip past right viewport edge');
  assert.ok(anchor.y >= 85, 'Fairy must stay below top navigation bar');
});

test('stepFairyPhysics converges smoothly toward target anchor', () => {
  let state = { x: 100, y: 100, vx: 0, vy: 0, tiltDeg: 0 };
  const target = { x: 520, y: 340, facing: 'right' as const };

  for (let i = 0; i < 180; i++) {
    state = stepFairyPhysics(state, target, 1 / 60, 'replying');
  }

  assert.ok(Math.abs(state.x - target.x) < 2, `Expected x near ${target.x}, got ${state.x}`);
  assert.ok(Math.abs(state.y - target.y) < 2, `Expected y near ${target.y}, got ${state.y}`);
});

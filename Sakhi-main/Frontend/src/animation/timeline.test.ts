import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INTRO_DURATION_SEC,
  computeChoreographyFrame,
  easeOutBack,
  getPhaseAtTime,
  smoothstep,
} from './timeline';

test('getPhaseAtTime transitions cleanly through all 5 intro phases', () => {
  assert.equal(getPhaseAtTime(0.1).phase, 'seed');
  assert.equal(getPhaseAtTime(1.0).phase, 'burst');
  assert.equal(getPhaseAtTime(2.5).phase, 'reveal');
  assert.equal(getPhaseAtTime(4.2).phase, 'live');
  assert.equal(getPhaseAtTime(6.1).phase, 'collapse');
});

test('easeOutBack starts at 0, overshoots slightly, and settles at 1', () => {
  assert.equal(easeOutBack(0), 0);
  assert.equal(easeOutBack(1), 1);
  assert.ok(easeOutBack(0.75) > 1, 'easeOutBack should overshoot past 1 around 0.75');
});

test('smoothstep is monotonic and clamped between 0 and 1', () => {
  assert.equal(smoothstep(1, 2, 0.5), 0);
  assert.equal(smoothstep(1, 2, 2.5), 1);
  assert.equal(smoothstep(1, 2, 1.5), 0.5);
});

test('computeChoreographyFrame sequences seed -> burst -> emblem -> Sakhi letters -> tagline', () => {
  const seedFrame = computeChoreographyFrame(0.35, true);
  assert.ok(seedFrame.seedScale > 0.5);
  assert.equal(seedFrame.emblemScale, 0);
  assert.equal(seedFrame.letterProgress[0], 0);

  const burstFrame = computeChoreographyFrame(1.2, true);
  assert.ok(burstFrame.burstSpread > 0.5);
  assert.ok(burstFrame.burstOpacity > 0.5);

  const revealFrame = computeChoreographyFrame(2.3, true);
  assert.ok(revealFrame.emblemScale > 0.8);
  assert.ok(revealFrame.letterProgress[0] > 0.3, 'Letter S should be revealing');
  assert.ok(
    revealFrame.letterProgress[0] > revealFrame.letterProgress[2],
    'Letters must stagger left-to-right from S to a',
  );
  assert.equal(revealFrame.letterProgress.length, 3);

  const liveFrame = computeChoreographyFrame(4.4, true);
  assert.ok(liveFrame.emblemScale > 0.99);
  assert.ok(liveFrame.dotProgress > 0.99);
  assert.ok(liveFrame.taglineOpacity > 0.95);
  assert.ok(liveFrame.haloOpacity > 0.95);
  assert.ok(Number.isFinite(liveFrame.wingFlutter));
});

test('loopMode=false holds in living breathing state instead of collapsing', () => {
  const heldFrame = computeChoreographyFrame(12.0, false);
  assert.equal(heldFrame.phase, 'live');
  assert.ok(heldFrame.emblemScale > 0.99);
  assert.ok(heldFrame.taglineOpacity > 0.99);
  assert.equal(heldFrame.letterProgress[2], 1);
});

test('loopMode=true wraps cleanly around INTRO_DURATION_SEC', () => {
  const f1 = computeChoreographyFrame(0.25, true, 0.25);
  const f2 = computeChoreographyFrame(INTRO_DURATION_SEC + 0.25, true, 0.25);
  assert.equal(f1.phase, f2.phase);
  assert.ok(Math.abs(f1.seedScale - f2.seedScale) < 1e-6);
});

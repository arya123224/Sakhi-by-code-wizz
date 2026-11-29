import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getFairyPalette,
  isValidSkyTheme,
  resolveInitialTheme,
  toggleSkyTheme,
} from './theme';
import { THEMES, THEME_ORDER } from '../context/ThemeContext';

test('resolveInitialTheme defaults to night and respects valid persisted values', () => {
  assert.equal(resolveInitialTheme(null), 'night');
  assert.equal(resolveInitialTheme(undefined), 'night');
  assert.equal(resolveInitialTheme('invalid'), 'night');
  assert.equal(resolveInitialTheme('day'), 'day');
  assert.equal(resolveInitialTheme('night'), 'night');
});

test('toggleSkyTheme alternates cleanly between night and day', () => {
  assert.equal(toggleSkyTheme('night'), 'day');
  assert.equal(toggleSkyTheme('day'), 'night');
  assert.equal(isValidSkyTheme('day'), true);
  assert.equal(isValidSkyTheme('dusk'), false);
});

test('getFairyPalette returns distinct contrast-tuned palettes for day and night', () => {
  const dayPalette = getFairyPalette('day');
  const nightPalette = getFairyPalette('night');

  assert.notEqual(dayPalette.wingStroke, nightPalette.wingStroke);
  assert.notEqual(dayPalette.arcStroke, nightPalette.arcStroke);
  assert.notEqual(dayPalette.bodyStroke, 'none');
  assert.equal(nightPalette.bodyStroke, 'none');
});

test('THEMES contains all 5 bespoke themes with complete color palettes and backdrops', () => {
  assert.equal(THEME_ORDER.length, 5);
  for (const id of THEME_ORDER) {
    const theme = (THEMES as any)[id];
    assert.ok(theme, `Theme ${id} must exist`);
    assert.ok(theme.name);
    assert.ok(theme.backdropImage);
    assert.ok(theme.mood);
    assert.ok(theme.mood.backdropFilter);
    assert.ok(theme.mood.ambientGradient);
    assert.ok(theme.mood.overlayTint);
    assert.ok(theme.vars);
    assert.ok(theme.lotusColors.primary);
  }
});

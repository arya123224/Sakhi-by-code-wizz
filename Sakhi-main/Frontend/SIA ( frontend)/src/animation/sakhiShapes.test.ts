import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createFairyLowerWingShape,
  createFairyUpperWingShape,
  createRoundedRectShape,
  createSiaGlyphSpecs,
} from './sakhiShapes';

test('createSiaGlyphSpecs produces all 3 Sia glyphs with valid non-degenerate extrusions', () => {
  const specs = createSiaGlyphSpecs();
  assert.deepEqual(
    specs.map((g) => g.char),
    ['S', 'i', 'a'],
  );

  for (const spec of specs) {
    const pts = spec.shape.getPoints(24);
    assert.ok(pts.length >= 8, `Glyph ${spec.char} should have smooth contour points`);
    const area = THREE.ShapeUtils.area(pts);
    assert.ok(Math.abs(area) > 0.02, `Glyph ${spec.char} area should be non-trivial, got ${area}`);

    const geo = new THREE.ExtrudeGeometry(spec.shape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    geo.computeBoundingBox();
    const size = new THREE.Vector3();
    geo.boundingBox!.getSize(size);
    assert.ok(Number.isFinite(size.x) && size.x > 0.1, `Glyph ${spec.char} width must be valid`);
    assert.ok(Number.isFinite(size.y) && size.y > 0.4, `Glyph ${spec.char} height must be valid`);
    geo.dispose();
  }
});

test('createFairyUpperWingShape, createFairyLowerWingShape and createRoundedRectShape generate clean closed geometries', () => {
  const upperWing = createFairyUpperWingShape();
  const upperGeo = new THREE.ExtrudeGeometry(upperWing, { depth: 0.015, bevelEnabled: true });
  upperGeo.computeBoundingBox();
  assert.ok(upperGeo.boundingBox!.max.x > 0.8);
  upperGeo.dispose();

  const lowerWing = createFairyLowerWingShape();
  const lowerGeo = new THREE.ExtrudeGeometry(lowerWing, { depth: 0.015, bevelEnabled: true });
  lowerGeo.computeBoundingBox();
  assert.ok(lowerGeo.boundingBox!.min.y < -0.4);
  lowerGeo.dispose();

  const rect = createRoundedRectShape(2.4, 4.9, 0.3);
  const rectGeo = new THREE.ShapeGeometry(rect);
  rectGeo.computeBoundingBox();
  assert.ok(rectGeo.boundingBox!.max.x > 1.15);
  rectGeo.dispose();
});

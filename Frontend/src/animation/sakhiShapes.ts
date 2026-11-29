import * as THREE from 'three';

export interface GlyphSpec {
  char: 'S' | 'i' | 'a';
  shape: THREE.Shape;
  width: number;
  advance: number;
}

/**
 * Evaluates a cubic Bezier curve at parameter t in [0, 1].
 */
function evalCubic(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number,
): [number, number] {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

/**
 * Builds a smooth closed THREE.Shape by offsetting a centerline polyline with
 * a smoothly varying half-width and rounded end caps.
 */
function buildRibbonShape(
  centerPts: [number, number][],
  halfWidthAt: (t: number) => number,
): THREE.Shape {
  const n = centerPts.length;
  const left: [number, number][] = [];
  const right: [number, number][] = [];

  for (let i = 0; i < n; i++) {
    const prev = centerPts[Math.max(0, i - 1)];
    const next = centerPts[Math.min(n - 1, i + 1)];
    let tx = next[0] - prev[0];
    let ty = next[1] - prev[1];
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    // Left normal (-ty, tx)
    const nx = -ty;
    const ny = tx;
    const hw = halfWidthAt(i / (n - 1));
    left.push([centerPts[i][0] + nx * hw, centerPts[i][1] + ny * hw]);
    right.push([centerPts[i][0] - nx * hw, centerPts[i][1] - ny * hw]);
  }

  // Build rounded end cap helper
  const shape = new THREE.Shape();
  shape.moveTo(left[0][0], left[0][1]);
  for (let i = 1; i < n; i++) {
    shape.lineTo(left[i][0], left[i][1]);
  }

  // Semicircle cap at end
  const endCenter = centerPts[n - 1];
  const endHw = halfWidthAt(1);
  const endTx = centerPts[n - 1][0] - centerPts[n - 2][0];
  const endTy = centerPts[n - 1][1] - centerPts[n - 2][1];
  const endAngle = Math.atan2(endTy, endTx);
  for (let s = 1; s <= 7; s++) {
    const a = endAngle + Math.PI / 2 - (s / 8) * Math.PI;
    shape.lineTo(endCenter[0] + Math.cos(a) * endHw, endCenter[1] + Math.sin(a) * endHw);
  }

  for (let i = n - 1; i >= 0; i--) {
    shape.lineTo(right[i][0], right[i][1]);
  }

  // Semicircle cap at start
  const startCenter = centerPts[0];
  const startHw = halfWidthAt(0);
  const startTx = centerPts[1][0] - centerPts[0][0];
  const startTy = centerPts[1][1] - centerPts[0][1];
  const startAngle = Math.atan2(startTy, startTx);
  for (let s = 1; s <= 7; s++) {
    const a = startAngle - Math.PI / 2 - (s / 8) * Math.PI;
    shape.lineTo(startCenter[0] + Math.cos(a) * startHw, startCenter[1] + Math.sin(a) * startHw);
  }

  shape.closePath();
  return shape;
}

/**
 * Elegant curved 'S' built from two joined cubic Bezier arcs with feminine calligraphic stroke modulation.
 */
function createShapeS(): THREE.Shape {
  const pts: [number, number][] = [];
  const segs = 26;
  // Upper loop: from top-right terminal curving over crown to center inflection
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    pts.push(evalCubic([0.46, 0.77], [0.40, 0.90], [0.08, 0.89], [0.09, 0.66], t));
  }
  // Middle S-spine transitioning to lower belly
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    pts.push(evalCubic([0.09, 0.66], [0.10, 0.45], [0.49, 0.45], [0.49, 0.22], t));
  }
  // Lower tail sweeping to bottom-left terminal
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    pts.push(evalCubic([0.49, 0.22], [0.49, 0.02], [0.14, 0.01], [0.06, 0.14], t));
  }

  return buildRibbonShape(pts, (t) => {
    // Graceful thick-thin modulation with soft flared terminals
    const spine = Math.sin(t * Math.PI) * 0.016;
    const waist = Math.exp(-Math.pow((t - 0.5) / 0.18, 2)) * 0.015;
    return 0.044 + spine + waist;
  });
}

/**
 * Clean single-story modern humanist 'a' with smooth circular bowl, right stem, and delicate tail flick.
 */
function createShapeA(): THREE.Shape {
  const shape = new THREE.Shape();
  const cx = 0.235;
  const cy = 0.27;
  const rx = 0.235;
  const ry = 0.265;

  // Trace outer silhouette smoothly CCW starting at top-right shoulder join
  shape.moveTo(0.41, 0.46);
  // Top arc over left bowl to bottom
  const arcSteps = 28;
  for (let i = 0; i <= arcSteps; i++) {
    const a = 0.55 + (i / arcSteps) * (Math.PI * 1.48); // ~31 deg -> ~297 deg
    shape.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  // Curve into right stem base and graceful feminine tail flick
  shape.quadraticCurveTo(0.39, 0.05, 0.42, 0.09);
  shape.lineTo(0.43, 0.04);
  shape.quadraticCurveTo(0.47, 0.00, 0.53, 0.02);
  shape.quadraticCurveTo(0.56, 0.04, 0.55, 0.08);
  shape.quadraticCurveTo(0.52, 0.09, 0.51, 0.16);
  // Ascend right stem smoothly to top rounded cap
  shape.lineTo(0.51, 0.49);
  shape.quadraticCurveTo(0.51, 0.54, 0.46, 0.54);
  shape.quadraticCurveTo(0.41, 0.54, 0.41, 0.46);
  shape.closePath();

  // Inner counter hole (wound CW)
  const hole = new THREE.Path();
  const holeRx = 0.125;
  const holeRy = 0.155;
  const holeSteps = 24;
  for (let i = 0; i <= holeSteps; i++) {
    const a = -(i / holeSteps) * Math.PI * 2;
    const x = cx + 0.01 + Math.cos(a) * holeRx;
    const y = cy + Math.sin(a) * holeRy;
    if (i === 0) hole.moveTo(x, y);
    else hole.lineTo(x, y);
  }
  hole.closePath();
  shape.holes.push(hole);

  return shape;
}

/**
 * Clean sculpted 'k' with tall ascender stem and crisp diagonal arms as a single non-intersecting contour.
 */
function createShapeK(): THREE.Shape {
  const s = new THREE.Shape();
  // Start bottom-left of stem and trace CCW
  s.moveTo(0.03, 0.02);
  s.quadraticCurveTo(0.03, 0.00, 0.08, 0.00);
  s.quadraticCurveTo(0.14, 0.00, 0.14, 0.03);
  s.lineTo(0.14, 0.21);
  // Lower diagonal leg outer bottom edge
  s.lineTo(0.21, 0.27);
  s.lineTo(0.39, 0.02);
  s.quadraticCurveTo(0.42, -0.01, 0.47, 0.01);
  s.quadraticCurveTo(0.51, 0.03, 0.48, 0.08);
  // Return up upper side of lower leg to crotch
  s.lineTo(0.29, 0.33);
  // Upper diagonal arm lower edge
  s.lineTo(0.47, 0.50);
  s.quadraticCurveTo(0.50, 0.53, 0.46, 0.56);
  s.quadraticCurveTo(0.42, 0.58, 0.38, 0.55);
  // Return down upper side of upper arm to stem
  s.lineTo(0.14, 0.33);
  // Up stem to tall ascender top
  s.lineTo(0.14, 0.85);
  s.quadraticCurveTo(0.14, 0.89, 0.085, 0.89);
  s.quadraticCurveTo(0.03, 0.89, 0.03, 0.85);
  s.closePath();
  return s;
}

/**
 * Clean sculpted 'h' with tall ascender and arched shoulder curving gracefully down to right foot.
 */
function createShapeH(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0.03, 0.02);
  s.quadraticCurveTo(0.03, 0.00, 0.085, 0.00);
  s.quadraticCurveTo(0.14, 0.00, 0.14, 0.03);
  // Up inner left stem to arch crotch
  s.lineTo(0.14, 0.34);
  // Inner arch curve
  s.bezierCurveTo(0.16, 0.46, 0.38, 0.46, 0.39, 0.32);
  // Down inner right leg
  s.lineTo(0.39, 0.03);
  s.quadraticCurveTo(0.39, 0.00, 0.445, 0.00);
  s.quadraticCurveTo(0.50, 0.00, 0.50, 0.03);
  // Up outer right leg
  s.lineTo(0.50, 0.33);
  // Outer arch curve peaking smoothly
  s.bezierCurveTo(0.50, 0.58, 0.22, 0.60, 0.14, 0.47);
  // Ascender top
  s.lineTo(0.14, 0.85);
  s.quadraticCurveTo(0.14, 0.89, 0.085, 0.89);
  s.quadraticCurveTo(0.03, 0.89, 0.03, 0.85);
  s.closePath();
  return s;
}

/**
 * Clean slender 'i' stem with soft rounded terminals (paired separately with a floating 3D gem dot).
 */
function createShapeI(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0.03, 0.03);
  s.quadraticCurveTo(0.03, 0.00, 0.085, 0.00);
  s.quadraticCurveTo(0.14, 0.00, 0.14, 0.03);
  s.lineTo(0.14, 0.50);
  s.quadraticCurveTo(0.14, 0.54, 0.085, 0.54);
  s.quadraticCurveTo(0.03, 0.54, 0.03, 0.50);
  s.closePath();
  return s;
}

export function createSiaGlyphSpecs(): GlyphSpec[] {
  return [
    { char: 'S', shape: createShapeS(), width: 0.55, advance: 0.62 },
    { char: 'i', shape: createShapeI(), width: 0.17, advance: 0.24 },
    { char: 'a', shape: createShapeA(), width: 0.56, advance: 0.58 },
  ];
}

/**
 * Sculpted upper butterfly-fairy wing extending rightwards (+X) from wing root (0, 0).
 */
export function createFairyUpperWingShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.18, 0.34, 0.58, 0.62, 0.86, 0.52);
  s.bezierCurveTo(1.02, 0.45, 0.96, 0.16, 0.72, 0.02);
  s.bezierCurveTo(0.48, -0.10, 0.20, -0.06, 0, 0);
  s.closePath();
  return s;
}

/**
 * Sculpted lower teardrop fairy wing extending rightwards & downwards (+X, -Y) from wing root (0, 0).
 */
export function createFairyLowerWingShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.22, -0.02, 0.58, -0.08, 0.64, -0.32);
  s.bezierCurveTo(0.68, -0.50, 0.42, -0.60, 0.22, -0.44);
  s.bezierCurveTo(0.10, -0.32, 0.03, -0.16, 0, 0);
  s.closePath();
  return s;
}

/**
 * Rounded rectangle 2D shape for smartphone frame & screen.
 */
export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);

  s.moveTo(x + r, y);
  s.lineTo(x + width - r, y);
  s.quadraticCurveTo(x + width, y, x + width, y + r);
  s.lineTo(x + width, y + height - r);
  s.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  s.lineTo(x + r, y + height);
  s.quadraticCurveTo(x, y + height, x, y + height - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  s.closePath();
  return s;
}

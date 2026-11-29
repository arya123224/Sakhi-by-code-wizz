import * as THREE from 'three';
import { SakhiPalette } from './palettes';
import {
  createRoundedRectShape,
  createSiaGlyphSpecs,
} from './sakhiShapes';
import {
  createBrushedBumpTexture,
  createScreenBackdropTexture,
  createSoftShadowTexture,
} from './textures';

export interface SakhiRig {
  rootGroup: THREE.Group;
  phoneGroup: THREE.Group;
  phoneShellGroup: THREE.Group;
  heroStageGroup: THREE.Group;
  seedMesh: THREE.Mesh;
  wordmarkGroup: THREE.Group;
  letterMeshes: THREE.Mesh[];
  dotGroup: THREE.Group;
  shadowMesh: THREE.Mesh;
  burstInstanced: THREE.InstancedMesh;
  burstSeeds: Array<{
    angle: number;
    elevation: number;
    radius: number;
    speed: number;
    scale: number;
    phaseOffset: number;
  }>;
  ambientOrbs: Array<{
    mesh: THREE.Mesh;
    basePos: THREE.Vector3;
    amp: number;
    freq: number;
    phase: number;
  }>;
  materials: {
    chassis: THREE.MeshPhysicalMaterial;
    trim: THREE.MeshPhysicalMaterial;
    screen: THREE.MeshStandardMaterial;
    outerPetal: THREE.MeshPhysicalMaterial;
    coreGem: THREE.MeshPhysicalMaterial;
    roseGold: THREE.MeshPhysicalMaterial;
    letterFace: THREE.MeshPhysicalMaterial;
    letterBevel: THREE.MeshPhysicalMaterial;
    burst: THREE.MeshPhysicalMaterial;
    orb: THREE.MeshPhysicalMaterial;
    shadow: THREE.MeshBasicMaterial;
  };
  applyPalette: (palette: SakhiPalette, maxAnisotropy: number) => void;
  dispose: () => void;
}

export function buildSakhiSceneRig(
  initialPalette: SakhiPalette,
  isSoftwareGl: boolean,
  maxAnisotropy: number,
): SakhiRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const brushedBump = track(createBrushedBumpTexture());
  const softShadowTex = track(createSoftShadowTexture());
  let screenTex = createScreenBackdropTexture(initialPalette, maxAnisotropy);

  // Calibrated PBR Materials
  const chassisMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.phoneChassisHex,
      metalness: 0.88,
      roughness: 0.22,
      bumpMap: brushedBump,
      bumpScale: 0.004,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
    }),
  );

  const trimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.phoneTrimHex,
      metalness: 0.94,
      roughness: 0.14,
      anisotropy: 0.8,
      clearcoat: 0.8,
    }),
  );

  const bezelGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#1F141A',
      metalness: 0.1,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );

  const screenMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: screenTex,
      roughness: 0.35,
      metalness: 0.02,
      emissive: new THREE.Color(initialPalette.screenHex),
      emissiveIntensity: 0.16,
    }),
  );

  const outerPetalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.petalOuterHex,
      roughness: 0.16,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
  );

  const coreGemMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.coreGemHex,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.85,
      iridescence: isSoftwareGl ? 0.35 : 1.0,
      iridescenceIOR: 1.45,
      transmission: isSoftwareGl ? 0 : 0.35,
      thickness: 0.8,
    }),
  );

  const roseGoldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.roseGoldHex,
      metalness: 0.94,
      roughness: 0.14,
      anisotropy: 0.85,
      bumpMap: brushedBump,
      bumpScale: 0.002,
      clearcoat: 0.85,
      clearcoatRoughness: 0.1,
    }),
  );

  const letterFaceMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.letterFaceHex,
      roughness: 0.28,
      metalness: 0.12,
      clearcoat: 0.55,
      clearcoatRoughness: 0.16,
      sheen: 0.45,
      sheenColor: new THREE.Color('#FFE5F0'),
    }),
  );

  const letterBevelMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.letterBevelHex,
      metalness: 0.92,
      roughness: 0.15,
      anisotropy: 0.8,
      clearcoat: 0.9,
    }),
  );

  const burstMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.2,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.95,
    }),
  );

  const orbMat = track(
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.orbTintHex,
      roughness: 0.25,
      metalness: 0.05,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.72,
    }),
  );

  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: softShadowTex,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );

  const rootGroup = new THREE.Group();

  // =========================================================================
  // 1. 3D SMARTPHONE MOCKUP (Multi-part composite assembly)
  // =========================================================================
  const phoneGroup = new THREE.Group();
  rootGroup.add(phoneGroup);

  const phoneShellGroup = new THREE.Group();
  phoneGroup.add(phoneShellGroup);

  const phoneW = 2.65;
  const phoneH = 5.45;
  const phoneDepth = 0.22;

  const chassisShape = createRoundedRectShape(phoneW, phoneH, 0.38);
  const chassisGeo = track(
    new THREE.ExtrudeGeometry(chassisShape, {
      depth: phoneDepth,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.045,
      bevelSegments: 4,
      curveSegments: 20,
    }),
  );
  chassisGeo.translate(0, 0, -phoneDepth / 2);
  const chassisMesh = new THREE.Mesh(chassisGeo, chassisMat);
  chassisMesh.castShadow = !isSoftwareGl;
  chassisMesh.receiveShadow = !isSoftwareGl;
  phoneShellGroup.add(chassisMesh);

  // Dark bezel glass rim
  const bezelShape = createRoundedRectShape(phoneW - 0.06, phoneH - 0.06, 0.35);
  const bezelGeo = track(new THREE.ShapeGeometry(bezelShape, 20));
  const bezelMesh = new THREE.Mesh(bezelGeo, bezelGlassMat);
  bezelMesh.position.z = phoneDepth / 2 + 0.047;
  phoneShellGroup.add(bezelMesh);

  // Luminous pearlescent screen
  const screenW = phoneW - 0.24;
  const screenH = phoneH - 0.24;
  const screenShape = createRoundedRectShape(screenW, screenH, 0.27);
  const screenGeo = track(new THREE.ShapeGeometry(screenShape, 20));
  const posAttr = screenGeo.attributes.position;
  const uvArr = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvArr[i * 2] = (posAttr.getX(i) + screenW / 2) / screenW;
    uvArr[i * 2 + 1] = (posAttr.getY(i) + screenH / 2) / screenH;
  }
  screenGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));

  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.z = phoneDepth / 2 + 0.056;
  screenMesh.receiveShadow = !isSoftwareGl;
  phoneShellGroup.add(screenMesh);

  // Top Dynamic Island / Speaker Pill
  const notchShape = createRoundedRectShape(0.68, 0.16, 0.08);
  const notchGeo = track(
    new THREE.ExtrudeGeometry(notchShape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    }),
  );
  const notchMesh = new THREE.Mesh(notchGeo, bezelGlassMat);
  notchMesh.position.set(0, screenH / 2 - 0.22, phoneDepth / 2 + 0.062);
  phoneShellGroup.add(notchMesh);

  // Side metallic buttons (Power + Volume)
  const btnGeo = track(new THREE.CapsuleGeometry(0.025, 0.34, 4, 8));
  const powerBtn = new THREE.Mesh(btnGeo, trimMat);
  powerBtn.position.set(phoneW / 2 + 0.045, 0.65, 0);
  phoneShellGroup.add(powerBtn);

  const volUpBtn = new THREE.Mesh(btnGeo, trimMat);
  volUpBtn.scale.set(1, 0.78, 1);
  volUpBtn.position.set(-phoneW / 2 - 0.045, 0.9, 0);
  phoneShellGroup.add(volUpBtn);

  const volDownBtn = new THREE.Mesh(btnGeo, trimMat);
  volDownBtn.scale.set(1, 0.78, 1);
  volDownBtn.position.set(-phoneW / 2 - 0.045, 0.42, 0);
  phoneShellGroup.add(volDownBtn);

  // Rear Camera Island
  const camIslandShape = createRoundedRectShape(0.92, 0.96, 0.2);
  const camIslandGeo = track(
    new THREE.ExtrudeGeometry(camIslandShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    }),
  );
  const camIsland = new THREE.Mesh(camIslandGeo, trimMat);
  camIsland.position.set(-0.62, 1.85, -phoneDepth / 2 - 0.075);
  phoneShellGroup.add(camIsland);

  // =========================================================================
  // 2. HERO STAGE (Centered cleanly on the display)
  // =========================================================================
  const heroStageGroup = new THREE.Group();
  heroStageGroup.position.set(0, 0.05, phoneDepth / 2 + 0.08);
  phoneGroup.add(heroStageGroup);

  // Contact shadow disc grounded beneath "Sia"
  const shadowGeo = track(new THREE.PlaneGeometry(2.05, 0.56));
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.set(0, -0.44, 0.01);
  heroStageGroup.add(shadowMesh);

  // Central Pearl Seed
  const seedGeo = track(new THREE.SphereGeometry(0.16, 24, 24));
  const seedMesh = new THREE.Mesh(seedGeo, coreGemMat);
  seedMesh.position.set(0, 0.14, 0.28);
  heroStageGroup.add(seedMesh);

  // =========================================================================
  // 3. IMPRESSIVE 3D EXTRUDED "Sia" NAME WORDMARK (Hero Centerpiece)
  // =========================================================================
  const wordmarkGroup = new THREE.Group();
  wordmarkGroup.position.set(0, -0.30, 0.30);
  heroStageGroup.add(wordmarkGroup);

  const glyphSpecs = createSiaGlyphSpecs();
  const totalWidth = glyphSpecs.reduce((sum, g, idx) => {
    return sum + (idx === glyphSpecs.length - 1 ? g.width : g.advance);
  }, 0);

  const wordScale = 1.06;
  const letterMeshes: THREE.Mesh[] = [];
  let cursorX = -totalWidth / 2;
  let iCenterX = 0;

  for (let idx = 0; idx < glyphSpecs.length; idx++) {
    const spec = glyphSpecs[idx];
    const geo = track(
      new THREE.ExtrudeGeometry(spec.shape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.016,
        bevelSegments: 3,
        curveSegments: 18,
      }),
    );
    geo.translate(0, 0, -0.055);

    const mesh = new THREE.Mesh(geo, [letterFaceMat, letterBevelMat]);
    const xPos = cursorX * wordScale;
    mesh.position.set(xPos, 0, 0);
    mesh.scale.setScalar(wordScale);
    mesh.castShadow = !isSoftwareGl;
    wordmarkGroup.add(mesh);
    letterMeshes.push(mesh);

    if (spec.char === 'i') {
      iCenterX = xPos + 0.085 * wordScale;
    }
    cursorX += spec.advance;
  }

  // Floating Rose-Diamond Gem Dot above 'i'
  const dotGroup = new THREE.Group();
  dotGroup.position.set(iCenterX, 0.72 * wordScale, 0.02);
  wordmarkGroup.add(dotGroup);

  const dotGemGeo = track(new THREE.OctahedronGeometry(0.128, 0));
  const dotGem = new THREE.Mesh(dotGemGeo, coreGemMat);
  dotGem.scale.set(0.95, 1.18, 0.95);
  dotGroup.add(dotGem);

  const dotCollarGeo = track(new THREE.TorusGeometry(0.118, 0.014, 10, 24));
  const dotCollar = new THREE.Mesh(dotCollarGeo, roseGoldMat);
  dotCollar.rotation.x = Math.PI / 2;
  dotGroup.add(dotCollar);

  // =========================================================================
  // 4. SPARKLE BURST INSTANCED DROPLETS & GEMS (36 instances)
  // =========================================================================
  const burstCount = 36;
  const burstGeo = track(new THREE.OctahedronGeometry(0.058, 1));
  const burstInstanced = new THREE.InstancedMesh(burstGeo, burstMat, burstCount);
  burstInstanced.position.set(0, 0.14, 0.34);
  burstInstanced.frustumCulled = false;

  const burstColorChoices = [
    new THREE.Color(initialPalette.petalOuterHex),
    new THREE.Color(initialPalette.petalInnerHex),
    new THREE.Color(initialPalette.coreGemHex),
    new THREE.Color(initialPalette.roseGoldHex),
  ];

  const burstSeeds: SakhiRig['burstSeeds'] = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < burstCount; i++) {
    const angle = (i / burstCount) * Math.PI * 2 + (i % 3) * 0.21;
    const elevation = ((i % 7) - 3) * 0.24;
    const radius = 0.62 + (i % 5) * 0.26;
    const speed = 0.8 + (i % 4) * 0.22;
    const scale = 0.55 + (i % 5) * 0.18;
    burstSeeds.push({
      angle,
      elevation,
      radius,
      speed,
      scale,
      phaseOffset: i * 0.37,
    });
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    burstInstanced.setMatrixAt(i, dummy.matrix);
    burstInstanced.setColorAt(i, burstColorChoices[i % burstColorChoices.length]);
  }
  burstInstanced.instanceMatrix.needsUpdate = true;
  if (burstInstanced.instanceColor) burstInstanced.instanceColor.needsUpdate = true;
  heroStageGroup.add(burstInstanced);

  // =========================================================================
  // 5. FLOATING STUDIO BOKEH ORBS
  // =========================================================================
  const orbGeo = track(new THREE.SphereGeometry(1, 28, 28));
  const orbConfigs = [
    { pos: new THREE.Vector3(-2.6, 1.4, -2.6), r: 0.72, amp: 0.16, freq: 0.7 },
    { pos: new THREE.Vector3(2.9, -0.4, -2.2), r: 1.08, amp: 0.22, freq: 0.55 },
    { pos: new THREE.Vector3(-2.8, -1.9, -1.6), r: 0.42, amp: 0.14, freq: 0.9 },
    { pos: new THREE.Vector3(1.9, 2.2, -3.4), r: 0.88, amp: 0.18, freq: 0.62 },
    { pos: new THREE.Vector3(-0.6, 2.5, -4.2), r: 1.15, amp: 0.12, freq: 0.48 },
    { pos: new THREE.Vector3(0.4, -2.5, -3.2), r: 0.62, amp: 0.15, freq: 0.78 },
    { pos: new THREE.Vector3(-3.8, 0.2, -4.5), r: 0.95, amp: 0.19, freq: 0.52 },
    { pos: new THREE.Vector3(3.6, 1.6, -4.8), r: 0.68, amp: 0.17, freq: 0.68 },
  ];

  const ambientOrbs: SakhiRig['ambientOrbs'] = orbConfigs.map((cfg, idx) => {
    const mesh = new THREE.Mesh(orbGeo, orbMat);
    mesh.position.copy(cfg.pos);
    mesh.scale.setScalar(cfg.r);
    rootGroup.add(mesh);
    return {
      mesh,
      basePos: cfg.pos.clone(),
      amp: cfg.amp,
      freq: cfg.freq,
      phase: idx * 0.9,
    };
  });

  const applyPalette = (palette: SakhiPalette, anisotropy: number) => {
    chassisMat.color.set(palette.phoneChassisHex);
    trimMat.color.set(palette.phoneTrimHex);
    outerPetalMat.color.set(palette.petalOuterHex);
    coreGemMat.color.set(palette.coreGemHex);
    roseGoldMat.color.set(palette.roseGoldHex);
    letterFaceMat.color.set(palette.letterFaceHex);
    letterBevelMat.color.set(palette.letterBevelHex);
    orbMat.color.set(palette.orbTintHex);
    screenMat.emissive.set(palette.screenHex);

    const nextScreenTex = createScreenBackdropTexture(palette, anisotropy);
    screenMat.map = nextScreenTex;
    screenMat.needsUpdate = true;
    screenTex.dispose();
    screenTex = nextScreenTex;

    const paletteBurstColors = [
      new THREE.Color(palette.petalOuterHex),
      new THREE.Color(palette.petalInnerHex),
      new THREE.Color(palette.coreGemHex),
      new THREE.Color(palette.roseGoldHex),
    ];
    for (let i = 0; i < burstCount; i++) {
      burstInstanced.setColorAt(i, paletteBurstColors[i % paletteBurstColors.length]);
    }
    if (burstInstanced.instanceColor) burstInstanced.instanceColor.needsUpdate = true;
  };

  const dispose = () => {
    screenTex.dispose();
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    rootGroup,
    phoneGroup,
    phoneShellGroup,
    heroStageGroup,
    seedMesh,
    wordmarkGroup,
    letterMeshes,
    dotGroup,
    shadowMesh,
    burstInstanced,
    burstSeeds,
    ambientOrbs,
    materials: {
      chassis: chassisMat,
      trim: trimMat,
      screen: screenMat,
      outerPetal: outerPetalMat,
      coreGem: coreGemMat,
      roseGold: roseGoldMat,
      letterFace: letterFaceMat,
      letterBevel: letterBevelMat,
      burst: burstMat,
      orb: orbMat,
      shadow: shadowMat,
    },
    applyPalette,
    dispose,
  };
}

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

interface PlatinumCinemaStageProps {
  paused?: boolean;
  skipIntroDrift?: boolean;
  compact?: boolean;
}

const BACKDROP_IMAGE = '/assets/sanctuary-modern-dreamy.jpg';

const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const shade = 115 + Math.floor((Math.sin(y * 0.7) * 0.5 + 0.5) * 30);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  return tex;
}

function createMistTexture(innerColor: string, outerColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.45, outerColor);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function PlatinumCinemaStage({
  paused = false,
  skipIntroDrift = false,
  compact = false,
}: PlatinumCinemaStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  const pointerRef = useRef({ x: 0, y: 0 });
  const [webglReady, setWebglReady] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      return;
    }

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xf4e6ec, 0.04);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.set(0, 0.15, skipIntroDrift ? 6.5 : 8.2);

    // 3-Point Studio Lighting + Blush Rose Ambient Bounce
    const hemiLight = new THREE.HemisphereLight(0xfff7fa, 0xe8b2c4, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff8fa, 2.25);
    keyLight.position.set(4.5, 5.5, 5.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const roseRimLight = new THREE.PointLight(0xef9fb8, 6.4, 18, 1.35);
    roseRimLight.position.set(-3.4, 1.6, -1.6);
    scene.add(roseRimLight);

    const pearlBounceLight = new THREE.PointLight(0xfdeaf0, 3.4, 16, 1.4);
    pearlBounceLight.position.set(3.2, -2.1, 2.5);
    scene.add(pearlBounceLight);

    // Procedural Textures
    const brushedTex = createBrushedMetalTexture();
    brushedTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const mistPearlTex = createMistTexture(
      'rgba(255, 246, 250, 0.52)',
      'rgba(244, 206, 220, 0.22)'
    );
    const mistRoseTex = createMistTexture(
      'rgba(238, 178, 198, 0.44)',
      'rgba(249, 228, 236, 0.14)'
    );

    // Composite Sculptural Platinum & Rose Halo Centerpiece (Translucent & Framing the Horizon)
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(compact ? 0 : -0.35, compact ? 0.15 : 0.35, 0);
    scene.add(sculptureGroup);

    const platinumMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0e8ee,
      metalness: 0.96,
      roughness: 0.14,
      roughnessMap: brushedTex,
      bumpMap: brushedTex,
      bumpScale: 0.008,
      anisotropy: 0.85,
      clearcoat: 0.75,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.45,
    });

    const pearlSatinMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7e3eb,
      metalness: 0.45,
      roughness: 0.24,
      sheen: 1.0,
      sheenRoughness: 0.28,
      sheenColor: new THREE.Color(0xf6b8cc),
      clearcoat: 0.55,
      envMapIntensity: 1.2,
    });

    const roseLuminousMat = new THREE.MeshStandardMaterial({
      color: 0xf3b8cb,
      emissive: 0xdf829e,
      emissiveIntensity: 0.65,
      metalness: 0.6,
      roughness: 0.2,
    });

    // Part 1: Slim Liquid Platinum Torus
    const primaryTorusGeo = new THREE.TorusGeometry(1.42, 0.075, 36, 120);
    const primaryTorus = new THREE.Mesh(primaryTorusGeo, platinumMat);
    primaryTorus.rotation.set(0.32, -0.45, 0.15);
    sculptureGroup.add(primaryTorus);

    // Part 2: Pearl Satin Inner Sculptural Ring
    const pearlRingGeo = new THREE.TorusGeometry(1.12, 0.042, 28, 100);
    const pearlRing = new THREE.Mesh(pearlRingGeo, pearlSatinMat);
    pearlRing.rotation.set(-0.4, 0.52, -0.2);
    sculptureGroup.add(pearlRing);

    // Part 3: Delicate Blush-Rose Inner Rim Accent
    const roseRimGeo = new THREE.TorusGeometry(1.28, 0.015, 20, 100);
    const roseRim = new THREE.Mesh(roseRimGeo, roseLuminousMat);
    roseRim.rotation.set(0.32, -0.45, 0.15);
    sculptureGroup.add(roseRim);

    // Part 4: Outer Chrome Meridian Halo
    const meridianGeo = new THREE.TorusGeometry(1.92, 0.022, 24, 120);
    const meridianRing = new THREE.Mesh(meridianGeo, platinumMat);
    meridianRing.rotation.set(1.1, 0.35, 0.4);
    sculptureGroup.add(meridianRing);

    // Part 5: Background Architectural Arch
    const backArchGeo = new THREE.TorusGeometry(2.38, 0.03, 24, 120);
    const backArch = new THREE.Mesh(backArchGeo, platinumMat);
    backArch.position.set(-0.4, -0.15, -1.5);
    backArch.rotation.set(-0.2, 0.28, 0.1);
    sculptureGroup.add(backArch);

    // Part 6: Delicate Translucent Silk Veil (subtle shimmer without obscuring landscape)
    const silkGeo = new THREE.PlaneGeometry(7.2, 1.15, 72, 18);
    const silkMat = new THREE.MeshPhysicalMaterial({
      color: 0xfdf0f5,
      metalness: 0.1,
      roughness: 0.28,
      sheen: 1.0,
      sheenRoughness: 0.24,
      sheenColor: new THREE.Color(0xf4b6cb),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      envMapIntensity: 1.15,
    });

    silkMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      silkMat.userData.shader = shader;
      shader.vertexShader =
        'uniform float uTime;\nvarying vec2 vSilkUv;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vSilkUv = uv;
        float pinch = sin(uv.x * 3.14159);
        transformed.y *= (0.4 + 0.6 * pinch);
        float wave1 = sin(position.x * 1.1 + uTime * 0.8) * 0.32;
        float wave2 = cos(position.x * 0.7 - position.y * 2.2 + uTime * 0.55) * 0.18;
        transformed.z += wave1 + wave2;
        transformed.y += sin(position.x * 0.65 + uTime * 0.45) * 0.24;
        `
      );
      shader.fragmentShader = 'varying vec2 vSilkUv;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
        float edgeY = smoothstep(0.0, 0.32, vSilkUv.y) * smoothstep(1.0, 0.68, vSilkUv.y);
        float edgeX = smoothstep(0.0, 0.2, vSilkUv.x) * smoothstep(1.0, 0.8, vSilkUv.x);
        gl_FragColor.a *= edgeY * edgeX;
        #include <dithering_fragment>
        `
      );
    };

    const silkRibbon = new THREE.Mesh(silkGeo, silkMat);
    silkRibbon.position.set(0, -0.25, -0.55);
    silkRibbon.rotation.set(-0.42, 0.2, -0.22);
    sculptureGroup.add(silkRibbon);

    // Part 7: Orbiting Pearl & Platinum Satellite Spheres
    const satelliteGeo = new THREE.SphereGeometry(0.09, 24, 24);
    const sat1 = new THREE.Mesh(satelliteGeo, pearlSatinMat);
    const sat2 = new THREE.Mesh(satelliteGeo, platinumMat);
    const sat3 = new THREE.Mesh(satelliteGeo, roseLuminousMat);
    sat1.scale.setScalar(1.05);
    sat2.scale.setScalar(0.75);
    sat3.scale.setScalar(0.55);
    sculptureGroup.add(sat1, sat2, sat3);

    // Subtle Atmospheric Light Glints (low opacity so landscape remains crisp)
    const mistGeo = new THREE.PlaneGeometry(4.8, 4.8);
    const mistConfigs = [
      { x: -2.0, y: -1.0, z: -2.2, scale: 1.3, tex: mistRoseTex, speed: 0.18 },
      { x: 1.8, y: 1.1, z: -1.6, scale: 1.2, tex: mistPearlTex, speed: -0.14 },
    ];
    const mistPlanes = mistConfigs.map((cfg) => {
      const mat = new THREE.MeshBasicMaterial({
        map: cfg.tex,
        transparent: true,
        depthWrite: false,
        opacity: 0.25,
      });
      const mesh = new THREE.Mesh(mistGeo, mat);
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      mesh.scale.setScalar(cfg.scale);
      scene.add(mesh);
      return { mesh, baseX: cfg.x, baseY: cfg.y, speed: cfg.speed, mat };
    });

    // Multi-Depth Instanced Particles (90 floating platinum & rose-pearl motes)
    const particleCount = 90;
    const particleGeo = new THREE.SphereGeometry(0.024, 10, 10);
    const particleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.85,
      roughness: 0.15,
      emissive: 0xf4d2dc,
      emissiveIntensity: 0.22,
    });
    const particles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    particles.frustumCulled = false;
    scene.add(particles);

    const particleData = Array.from({ length: particleCount }, (_, i) => {
      const tier = i % 3; // 0: foreground, 1: midground, 2: background
      const zRange = tier === 0 ? [1.2, 2.8] : tier === 1 ? [-1.2, 1.0] : [-4.2, -1.6];
      return {
        x: (Math.sin(i * 12.9898) * 0.5 + 0.5 - 0.5) * 7.5,
        y: (Math.cos(i * 78.233) * 0.5 + 0.5 - 0.5) * 5.2,
        z: zRange[0] + ((i * 0.37) % 1) * (zRange[1] - zRange[0]),
        scale: tier === 0 ? 1.25 : tier === 1 ? 0.85 : 0.6,
        speed: 0.2 + (i % 7) * 0.05,
        phase: i * 0.83,
      };
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    setWebglReady(true);

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let lastTime = performance.now();
    let elapsedTotal = 0;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (!pausedRef.current) {
        elapsedTotal += dt;
      }

      const t = elapsedTotal;

      // Cinematic Camera Intro Dolly + Smooth 4D Pointer Parallax
      const targetZ = skipIntroDrift
        ? 6.5
        : THREE.MathUtils.lerp(8.2, 6.45, Math.min(t / 3.2, 1));
      const targetCamX = pointerRef.current.x * 0.42 + Math.sin(t * 0.18) * 0.15;
      const targetCamY = pointerRef.current.y * 0.28 + 0.12 + Math.cos(t * 0.15) * 0.1;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 3.0, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 3.0, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 2.2, dt);
      camera.lookAt(0, compact ? 0.05 : 0.15, 0);

      // Sculptural Motion
      primaryTorus.rotation.z = 0.15 + t * 0.08;
      primaryTorus.rotation.x = 0.32 + Math.sin(t * 0.25) * 0.08;
      roseRim.rotation.copy(primaryTorus.rotation);

      pearlRing.rotation.y = 0.52 - t * 0.11;
      pearlRing.rotation.x = -0.4 + Math.cos(t * 0.22) * 0.09;

      meridianRing.rotation.y = 0.35 + t * 0.06;
      backArch.rotation.z = 0.1 + Math.sin(t * 0.12) * 0.06;

      if (silkMat.userData.shader) {
        silkMat.userData.shader.uniforms.uTime.value = t;
      }

      // Orbiting Satellites
      sat1.position.set(Math.cos(t * 0.5) * 2.05, Math.sin(t * 0.5) * 0.9, Math.sin(t * 0.35) * 0.8);
      sat2.position.set(Math.sin(t * 0.38 + 2.1) * 1.65, Math.cos(t * 0.42) * 1.25, Math.cos(t * 0.38) * 0.9);
      sat3.position.set(Math.cos(t * 0.62 + 4.0) * 1.35, Math.sin(t * 0.62) * 1.15, -0.5);

      // Volumetric Mist Drift
      for (const m of mistPlanes) {
        m.mesh.position.x = m.baseX + Math.sin(t * m.speed) * 0.35;
        m.mesh.position.y = m.baseY + Math.cos(t * m.speed * 0.8) * 0.2;
      }

      // Multi-Depth Particles
      for (let i = 0; i < particleCount; i++) {
        const p = particleData[i];
        const py = ((p.y + t * p.speed * 0.35 + 2.8) % 5.6) - 2.8;
        const px = p.x + Math.sin(t * 0.4 + p.phase) * 0.18;
        _dummy.position.set(px, py, p.z);
        _dummy.scale.setScalar(p.scale * (0.85 + Math.sin(t * 1.2 + p.phase) * 0.15));
        _dummy.updateMatrix();
        particles.setMatrixAt(i, _dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      primaryTorusGeo.dispose();
      pearlRingGeo.dispose();
      roseRimGeo.dispose();
      meridianGeo.dispose();
      backArchGeo.dispose();
      silkGeo.dispose();
      satelliteGeo.dispose();
      mistGeo.dispose();
      particleGeo.dispose();

      platinumMat.dispose();
      pearlSatinMat.dispose();
      roseLuminousMat.dispose();
      silkMat.dispose();
      particleMat.dispose();
      mistPlanes.forEach((m) => m.mat.dispose());

      brushedTex.dispose();
      mistPearlTex.dispose();
      mistRoseTex.dispose();
      envTexture.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact, skipIntroDrift]);

  return (
    <div
      className="absolute inset-0 w-full h-full overflow-hidden select-none bg-[#f3e5eb]"
      data-testid="platinum-cinema-stage"
      data-webgl-ready={webglReady ? 'true' : 'false'}
    >
      {/* User Pastel Rose & Pearl Valley Background */}
      <img
        src={BACKDROP_IMAGE}
        alt="Pastel rose and pearl-ivory sculpted valley illuminated by warm horizon light"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-100 transition-opacity duration-700"
      />

      {/* Subtle Soft-Rose Atmospheric Depth Veil */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 60% 35%, rgba(255, 245, 248, 0.08) 0%, rgba(247, 218, 229, 0.2) 60%, rgba(238, 210, 224, 0.34) 100%)',
        }}
      />

      {/* Isolated WebGL Canvas Container */}
      {!contextLost && (
        <div
          ref={mountRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full"
        />
      )}

      {/* Lower-Left Scrim for S.A.K.H.I Wordmark & Copy Readability */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#faf1f5]/92 via-[#faf1f5]/20 to-transparent"
      />
    </div>
  );
}

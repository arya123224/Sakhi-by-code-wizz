import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { PaletteId, SAKHI_PALETTES } from '../../animation/palettes';
import { SakhiRig, buildSakhiSceneRig } from '../../animation/sakhiSceneBuilder';
import {
  INTRO_DURATION_SEC,
  IntroPhase,
  computeChoreographyFrame,
} from '../../animation/timeline';

export type StageViewMode = 'phone' | 'splash';

export interface SakhiIntroCanvasProps {
  paletteId: PaletteId;
  viewMode: StageViewMode;
  isPlaying: boolean;
  loopMode: boolean;
  speed: number;
  scrubTimeSec: number | null;
  replayToken: number;
  onTimelineTick: (timeSec: number, phase: IntroPhase) => void;
}

// Pre-allocated scratch helpers outside render loop (zero GC churn)
const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function SakhiIntroCanvas({
  paletteId,
  viewMode,
  isPlaying,
  loopMode,
  speed,
  scrubTimeSec,
  replayToken,
  onTimelineTick,
}: SakhiIntroCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store reactive React props in refs so WebGLRenderer is mounted once
  const paletteRef = useRef<PaletteId>(paletteId);
  const viewModeRef = useRef<StageViewMode>(viewMode);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const loopModeRef = useRef<boolean>(loopMode);
  const speedRef = useRef<number>(speed);
  const onTickRef = useRef(onTimelineTick);

  // Mutable playback state inside WebGL loop
  const animTimeRef = useRef<number>(0);
  const continuousClockRef = useRef<number>(0);
  const rigRef = useRef<SakhiRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    paletteRef.current = paletteId;
    const pal = SAKHI_PALETTES[paletteId];
    if (sceneRef.current && rigRef.current && rendererRef.current) {
      sceneRef.current.background = new THREE.Color(pal.bgHex);
      sceneRef.current.fog = new THREE.FogExp2(pal.fogHex, 0.045);
      rigRef.current.applyPalette(pal, rendererRef.current.capabilities.getMaxAnisotropy());
    }
  }, [paletteId]);

  useEffect(() => {
    viewModeRef.current = viewMode;
    if (rigRef.current) {
      rigRef.current.phoneShellGroup.visible = viewMode === 'phone';
    }
  }, [viewMode]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    loopModeRef.current = loopMode;
  }, [loopMode]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    onTickRef.current = onTimelineTick;
  }, [onTimelineTick]);

  // Handle explicit scrub seek
  useEffect(() => {
    if (scrubTimeSec !== null) {
      animTimeRef.current = scrubTimeSec;
    }
  }, [scrubTimeSec]);

  // Handle replay trigger
  useEffect(() => {
    if (replayToken > 0) {
      animTimeRef.current = 0;
    }
  }, [replayToken]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const initialPal = SAKHI_PALETTES[paletteRef.current];

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('data-testid', 'sakhi-webgl-canvas');

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialPal.bgHex);
    scene.fog = new THREE.FogExp2(initialPal.fogHex, 0.045);
    sceneRef.current = scene;

    // Mandatory Studio Environment Reflections on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(0, 0.15, 7.6);
    camera.lookAt(0, 0, 0);

    // Three-point warm/cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#FFF5FA', '#D9C5E8', 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF5EC', 1.85);
    keyLight.position.set(4.5, 6.2, 5.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#F9B8D8', 1.15);
    rimLight.position.set(-5.0, 2.5, -3.5);
    scene.add(rimLight);

    const fillPoint = new THREE.PointLight('#FDE2EE', 1.2, 16, 1.5);
    fillPoint.position.set(-2.5, -1.5, 4.2);
    scene.add(fillPoint);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight('#FFF6FA', 2.4, 4.2, 6.5);
      softbox.position.set(3.2, 1.8, 4.8);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rig = buildSakhiSceneRig(initialPal, isSoftwareGl, maxAniso);
    scene.add(rig.rootGroup);
    rigRef.current = rig;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer parallax + subtle drag orbit state
    let targetParallaxX = 0;
    let targetParallaxY = 0;
    let smoothParallaxX = 0;
    let smoothParallaxY = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragOffsetYaw = 0;
    let dragOffsetPitch = 0;
    let smoothDragYaw = 0;
    let smoothDragPitch = 0;

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      targetParallaxX = nx;
      targetParallaxY = ny;

      if (isDragging) {
        const dx = (e.clientX - dragStartX) / Math.max(1, rect.width);
        const dy = (e.clientY - dragStartY) / Math.max(1, rect.height);
        dragOffsetYaw = THREE.MathUtils.clamp(dragOffsetYaw + dx * 2.2, -0.9, 0.9);
        dragOffsetPitch = THREE.MathUtils.clamp(dragOffsetPitch + dy * 1.4, -0.5, 0.5);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    domEl.addEventListener('webglcontextlost', handleContextLost);
    domEl.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);

    // Render loop state
    let disposed = false;
    let frameId = 0;
    let lastNow = performance.now();
    let lastHudReport = 0;
    let currentViewBlend = viewModeRef.current === 'phone' ? 1 : 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      // Allow larger dt (up to 0.6s) so software WebGL advances at real-time speed
      const rawDt = Math.min(0.6, (now - lastNow) / 1000);
      lastNow = now;

      continuousClockRef.current += rawDt;

      if (isPlayingRef.current) {
        animTimeRef.current += rawDt * speedRef.current;
        if (loopModeRef.current && animTimeRef.current >= INTRO_DURATION_SEC) {
          animTimeRef.current = animTimeRef.current % INTRO_DURATION_SEC;
        }
      }

      const frame = computeChoreographyFrame(
        animTimeRef.current,
        loopModeRef.current,
        continuousClockRef.current,
      );

      // Immediate view mode visibility + damped stage transform
      const isPhoneMode = viewModeRef.current === 'phone';
      rig.phoneShellGroup.visible = isPhoneMode;
      const targetViewBlend = isPhoneMode ? 1 : 0;
      currentViewBlend = THREE.MathUtils.damp(currentViewBlend, targetViewBlend, 9.0, rawDt);

      // Damped parallax & drag inspection
      if (!isDragging) {
        dragOffsetYaw = THREE.MathUtils.damp(dragOffsetYaw, 0, 2.2, rawDt);
        dragOffsetPitch = THREE.MathUtils.damp(dragOffsetPitch, 0, 2.2, rawDt);
      }
      smoothParallaxX = THREE.MathUtils.damp(smoothParallaxX, targetParallaxX, 5, rawDt);
      smoothParallaxY = THREE.MathUtils.damp(smoothParallaxY, targetParallaxY, 5, rawDt);
      smoothDragYaw = THREE.MathUtils.damp(smoothDragYaw, dragOffsetYaw, 8, rawDt);
      smoothDragPitch = THREE.MathUtils.damp(smoothDragPitch, dragOffsetPitch, 8, rawDt);

      // 1. Phone / Stage Rig orientation & framing (centered in full viewport)
      if (isPhoneMode) {
        rig.phoneGroup.position.set(0, 0.08, 0);
        rig.phoneGroup.scale.setScalar(0.92);
        rig.phoneGroup.rotation.set(
          frame.phoneRotX + smoothParallaxY * 0.07 + smoothDragPitch,
          frame.phoneRotY + smoothParallaxX * 0.11 + smoothDragYaw,
          frame.phoneRotZ,
        );
        rig.heroStageGroup.scale.setScalar(1.0);
        rig.heroStageGroup.position.set(0, 0.05, 0.2);
      } else {
        rig.phoneGroup.position.set(0, 0.14, 0);
        rig.phoneGroup.scale.setScalar(1.0);
        rig.phoneGroup.rotation.set(
          smoothParallaxY * 0.09 + smoothDragPitch,
          smoothParallaxX * 0.14 + smoothDragYaw,
          0,
        );
        rig.heroStageGroup.scale.setScalar(1.24);
        rig.heroStageGroup.position.set(0, -0.04, 0.0);
      }

      // Camera smooth zoom (frames whole 3D smartphone with breathing room)
      const targetCamZ = isPhoneMode
        ? THREE.MathUtils.lerp(9.6, 8.2, frame.cameraZoom)
        : THREE.MathUtils.lerp(7.1, 6.1, frame.cameraZoom);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamZ, 5.5, rawDt);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, smoothParallaxX * 0.18, 4, rawDt);
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        0.05 - smoothParallaxY * 0.14,
        4,
        rawDt,
      );
      camera.lookAt(0, 0.1, 0);

      // 2. Seed Pearl
      rig.seedMesh.visible = frame.seedScale > 0.01;
      rig.seedMesh.scale.setScalar(Math.max(0.001, frame.seedScale));
      rig.seedMesh.position.y = 0.14 + frame.seedDropY;

      // 3. Sparkle Burst Instanced Droplets
      const showBurst = frame.burstOpacity > 0.01;
      rig.burstInstanced.visible = showBurst;
      if (showBurst) {
        rig.materials.burst.opacity = frame.burstOpacity;
        const seeds = rig.burstSeeds;
        for (let i = 0; i < seeds.length; i++) {
          const s = seeds[i];
          const theta = s.angle + frame.burstSpin * s.speed;
          const r = s.radius * frame.burstSpread;
          _dummy.position.set(
            Math.cos(theta) * r,
            s.elevation * frame.burstSpread + Math.sin(theta * 2 + s.phaseOffset) * 0.12,
            Math.sin(theta) * r * 0.55,
          );
          _dummy.rotation.set(theta * 1.4, theta * 0.9, s.phaseOffset);
          _dummy.scale.setScalar(s.scale * (0.4 + 0.6 * frame.burstSpread));
          _dummy.updateMatrix();
          rig.burstInstanced.setMatrixAt(i, _dummy.matrix);
        }
        rig.burstInstanced.instanceMatrix.needsUpdate = true;
      }

      // 4. 3D Extruded "Sia" Wordmark Letters (Live floating & subtle 3D sway)
      const siaWordScale = 1.06;
      const wordSwayY = Math.sin(continuousClockRef.current * 1.35) * 0.08;
      rig.wordmarkGroup.rotation.y = wordSwayY;
      rig.wordmarkGroup.rotation.z = Math.sin(continuousClockRef.current * 1.05) * 0.025;

      for (let i = 0; i < rig.letterMeshes.length; i++) {
        const p = frame.letterProgress[i];
        const m = rig.letterMeshes[i];
        m.visible = p > 0.01;
        if (m.visible) {
          const s = siaWordScale * Math.max(0.01, p);
          m.scale.setScalar(s);
          m.position.y = (1 - Math.min(1, p)) * -0.22 + Math.sin(continuousClockRef.current * 2.2 - i * 0.45) * 0.022;
          m.rotation.y = (1 - Math.min(1, p)) * 0.95;
        }
      }

      // Floating Rose-Diamond Dot over 'i'
      rig.dotGroup.visible = frame.dotProgress > 0.01;
      if (rig.dotGroup.visible) {
        rig.dotGroup.scale.setScalar(Math.max(0.01, frame.dotProgress));
        rig.dotGroup.position.y =
          0.72 * siaWordScale + (1 - Math.min(1, frame.dotProgress)) * 0.28 + frame.breathWave * 0.022;
        rig.dotGroup.rotation.y = continuousClockRef.current * 1.1;
      }

      // Grounded Contact Shadow beneath Sia
      rig.shadowMesh.visible = isPhoneMode && frame.shadowOpacity > 0.01;
      rig.shadowMesh.scale.set(frame.shadowScale, frame.shadowScale, 1);
      rig.materials.shadow.opacity = frame.shadowOpacity;

      // 7. Ambient Floating Studio Spheres
      for (let i = 0; i < rig.ambientOrbs.length; i++) {
        const orb = rig.ambientOrbs[i];
        const t = continuousClockRef.current * orb.freq + orb.phase;
        orb.mesh.position.set(
          orb.basePos.x + Math.sin(t) * orb.amp - smoothParallaxX * 0.25,
          orb.basePos.y + Math.cos(t * 0.85) * orb.amp + smoothParallaxY * 0.2,
          orb.basePos.z,
        );
      }

      renderer.render(scene, camera);

      // Throttled HUD sync (~10Hz)
      if (now - lastHudReport > 100) {
        lastHudReport = now;
        onTickRef.current(frame.elapsedSec, frame.phase);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('webglcontextlost', handleContextLost);
      domEl.removeEventListener('webglcontextrestored', handleContextRestored);
      rig.dispose();
      envTex.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  if (contextLost) {
    const pal = SAKHI_PALETTES[paletteId];
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-8 text-center"
        style={{ background: pal.bgGradientCss, color: pal.uiText }}
      >
        <div className="font-display text-6xl font-semibold tracking-tight mb-3" style={{ color: pal.letterFaceHex }}>
          Sakhi
        </div>
        <p className="text-sm max-w-md" style={{ color: pal.uiMuted }}>
          Your gentle AI companion — 3D WebGL context was suspended. Reload or restore graphics to resume the live stage.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full cursor-grab active:cursor-grabbing select-none"
      aria-label="Sia 3D live intro animation viewport"
    />
  );
}

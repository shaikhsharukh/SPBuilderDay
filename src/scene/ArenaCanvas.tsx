'use client';

import { useEffect, useRef } from 'react';
import type { CombatEvent, MatchSnapshot, PlayerSlot } from '@/game/types';
import { createFighterRig } from './fighterRig';
import { buildSingaporeStage } from './stageBuilder';
import { VfxManager } from './vfxManager';

export interface ScreenBubbleAnchor {
  slot: PlayerSlot;
  xPercent: number;
  yPercent: number;
}

interface ArenaCanvasProps {
  getSnapshot: () => MatchSnapshot;
  drainVisualEvents: () => CombatEvent[];
  onBackendReady?: (backend: 'webgpu' | 'webgl2') => void;
  onBubbleAnchors?: (anchors: [ScreenBubbleAnchor, ScreenBubbleAnchor]) => void;
}

export default function ArenaCanvas({
  getSnapshot,
  drainVisualEvents,
  onBackendReady,
  onBubbleAnchors,
}: ArenaCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const getSnapshotRef = useRef(getSnapshot);
  const drainEventsRef = useRef(drainVisualEvents);
  const onBackendRef = useRef(onBackendReady);
  const onAnchorsRef = useRef(onBubbleAnchors);

  getSnapshotRef.current = getSnapshot;
  drainEventsRef.current = drainVisualEvents;
  onBackendRef.current = onBackendReady;
  onAnchorsRef.current = onBubbleAnchors;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanupFn: (() => void) | null = null;

    async function initThree() {
      const THREE = await import('three/webgpu');
      if (disposed || !container) return;

      const renderer = new THREE.WebGPURenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      await renderer.init();
      if (disposed) {
        renderer.dispose();
        return;
      }

      const isWebGPU = Boolean(
        (renderer.backend as { isWebGPUBackend?: boolean } | undefined)?.isWebGPUBackend,
      );
      onBackendRef.current?.(isWebGPU ? 'webgpu' : 'webgl2');

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        44,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        120,
      );
      camera.position.set(0, 2.35, 9.2);
      camera.lookAt(0, 1.35, 0);

      // Optional RenderPipeline + TSL Bloom (fallback smoothly to direct render)
      let renderPipeline: { render: () => void; dispose?: () => void } | null = null;
      try {
        const [{ pass }, { bloom }] = await Promise.all([
          import('three/tsl'),
          import('three/addons/tsl/display/BloomNode.js'),
        ]);
        const pipeline = new THREE.RenderPipeline(renderer);
        const scenePass = pass(scene, camera);
        const sceneColor = scenePass.getTextureNode('output');
        const bloomPass = bloom(sceneColor, 0.35, 0.35, 0.88);
        pipeline.outputNode = sceneColor.add(bloomPass);
        renderPipeline = pipeline;
      } catch {
        renderPipeline = null;
      }

      const stage = buildSingaporeStage(scene);
      const initialSnap = getSnapshotRef.current();
      const rig1 = createFighterRig(
        initialSnap.fighters[0].fighterId,
        initialSnap.fighters[0].useMirrorPalette,
      );
      const rig2 = createFighterRig(
        initialSnap.fighters[1].fighterId,
        initialSnap.fighters[1].useMirrorPalette,
      );
      scene.add(rig1.root, rig2.root);

      const vfx = new VfxManager(scene);

      let shakeIntensity = 0;
      let lastTime = performance.now();
      const vecProj1 = new THREE.Vector3();
      const vecProj2 = new THREE.Vector3();

      const handleResize = () => {
        if (!container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      renderer.setAnimationLoop(() => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const timeSec = now / 1000;

        const snap = getSnapshotRef.current();
        const [f1, f2] = snap.fighters;

        rig1.updateFromSim(f1, timeSec);
        rig2.updateFromSim(f2, timeSec);
        vfx.syncProjectiles(snap.projectiles, timeSec);

        const events = drainEventsRef.current();
        for (const ev of events) {
          vfx.spawnFromEvent(ev);
          if (ev.type === 'super' || ev.type === 'ko' || ev.type === 'double_ko') {
            shakeIntensity = 0.45;
          } else if (ev.type === 'hit') {
            shakeIntensity = Math.max(shakeIntensity, 0.16);
          }
        }
        vfx.update(dt);

        const hype =
          (f1.superMeter >= 100 || f2.superMeter >= 100 ? 0.5 : 0) +
          (snap.phase === 'round_over' || snap.phase === 'match_over' ? 0.8 : 0);
        stage.update(timeSec, hype);

        // Dynamic Street-Fighter 3D perspective camera framing
        const midX = (f1.x + f2.x) * 0.5;
        const dist = Math.abs(f1.x - f2.x);
        const targetZ =
          snap.phase === 'round_over' || snap.phase === 'match_over'
            ? 5.9
            : Math.min(10.8, Math.max(7.2, 6.5 + dist * 0.4));
        const targetY = snap.phase === 'round_over' ? 1.65 : 1.95;

        shakeIntensity = Math.max(0, shakeIntensity - dt * 1.4);
        const sx = (Math.random() - 0.5) * shakeIntensity;
        const sy = (Math.random() - 0.5) * shakeIntensity;

        const targetCamX = midX * 0.65 + Math.sin(timeSec * 0.45) * 0.25;
        camera.position.x += (targetCamX - camera.position.x) * 0.12 + sx;
        camera.position.y += (targetY - camera.position.y) * 0.12 + sy;
        camera.position.z += (targetZ - camera.position.z) * 0.1;
        camera.lookAt(midX * 0.9, 1.38, 0);

        if (onAnchorsRef.current) {
          vecProj1.set(f1.x, f1.y + 2.25, 0).project(camera);
          vecProj2.set(f2.x, f2.y + 2.25, 0).project(camera);
          onAnchorsRef.current([
            {
              slot: 1,
              xPercent: Math.min(84, Math.max(16, (vecProj1.x * 0.5 + 0.5) * 100)),
              yPercent: Math.min(62, Math.max(16, (-vecProj1.y * 0.5 + 0.5) * 100)),
            },
            {
              slot: 2,
              xPercent: Math.min(84, Math.max(16, (vecProj2.x * 0.5 + 0.5) * 100)),
              yPercent: Math.min(62, Math.max(16, (-vecProj2.y * 0.5 + 0.5) * 100)),
            },
          ]);
        }

        if (renderPipeline) {
          try {
            renderPipeline.render();
          } catch {
            renderPipeline = null;
            renderer.render(scene, camera);
          }
        } else {
          renderer.render(scene, camera);
        }
      });

      cleanupFn = () => {
        window.removeEventListener('resize', handleResize);
        renderer.setAnimationLoop(null);
        vfx.dispose();
        rig1.dispose();
        rig2.dispose();
        stage.dispose();
        renderPipeline?.dispose?.();
        renderer.dispose();
      };
    }

    void initThree();

    return () => {
      disposed = true;
      cleanupFn?.();
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full overflow-hidden bg-[#070517]" />;
}

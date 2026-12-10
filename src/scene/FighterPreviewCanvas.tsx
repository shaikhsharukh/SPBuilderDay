'use client';

import { useEffect, useRef } from 'react';
import { FIGHTERS } from '@/game/fighters';
import type { FighterId, FighterSimState } from '@/game/types';
import { createFighterRig } from './fighterRig';

interface FighterPreviewCanvasProps {
  fighterId: FighterId;
  useMirror?: boolean;
}

export default function FighterPreviewCanvas({
  fighterId,
  useMirror = false,
}: FighterPreviewCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fighterIdRef = useRef(fighterId);
  const mirrorRef = useRef(useMirror);

  fighterIdRef.current = fighterId;
  mirrorRef.current = useMirror;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let cleanupFn: (() => void) | null = null;

    async function init() {
      const THREE = await import('three/webgpu');
      if (disposed || !container) return;

      const renderer = new THREE.WebGPURenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      await renderer.init();
      if (disposed) {
        renderer.dispose();
        return;
      }

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        30,
      );
      camera.position.set(0, 1.5, 4.1);
      camera.lookAt(0, 1.1, 0);

      const hemi = new THREE.HemisphereLight('#93c5fd', '#1e1b4b', 1.3);
      const key = new THREE.DirectionalLight('#fff7ed', 2.4);
      key.position.set(2, 5, 4);
      const rim = new THREE.DirectionalLight('#f43f5e', 1.8);
      rim.position.set(-3, 3, -3);
      scene.add(hemi, key, rim);

      const pedestalGeo = new THREE.CylinderGeometry(1.1, 1.25, 0.2, 24);
      const pedestalMat = new THREE.MeshStandardMaterial({
        color: '#0f172a',
        emissive: '#22d3ee',
        emissiveIntensity: 0.55,
      });
      const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
      pedestal.position.y = -0.1;
      scene.add(pedestal);

      const rig = createFighterRig(fighterIdRef.current, mirrorRef.current);
      scene.add(rig.root);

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
        const t = performance.now() / 1000;
        const id = fighterIdRef.current;
        const profile = FIGHTERS[id];
        const previewState: FighterSimState = {
          slot: 1,
          fighterId: id,
          useMirrorPalette: mirrorRef.current,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          facing: 1,
          health: profile.maxHealth,
          maxHealth: profile.maxHealth,
          superMeter: 100,
          state: 'idle',
          stateFrame: 0,
          activeMoveId: null,
          moveHitApplied: false,
          comboCount: 0,
          comboTimerFrames: 0,
          roundsWon: 0,
          maxComboMatch: 0,
          specialsLandedMatch: 0,
          roastsFiredMatch: 0,
        };
        rig.updateFromSim(previewState, t);
        rig.root.rotation.y = Math.sin(t * 0.85) * 0.55 - 0.35;
        renderer.render(scene, camera);
      });

      cleanupFn = () => {
        window.removeEventListener('resize', handleResize);
        renderer.setAnimationLoop(null);
        rig.dispose();
        pedestalGeo.dispose();
        pedestalMat.dispose();
        renderer.dispose();
      };
    }

    void init();

    return () => {
      disposed = true;
      cleanupFn?.();
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full" />;
}

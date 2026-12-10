'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CombatEngine, FPS } from '@/game/combatEngine';
import {
  DEMO_MATCHUPS,
  computeDemoAiInputs,
  pickDemoRoast,
} from '@/game/demoAttract';
import { FIGHTERS, getFighterPortrait } from '@/game/fighters';
import type { CombatEvent, MatchSnapshot, PlayerSlot } from '@/game/types';
import type { ScreenBubbleAnchor } from '@/scene/ArenaCanvas';

const ArenaCanvas = dynamic(() => import('@/scene/ArenaCanvas'), { ssr: false });

interface DemoBubble {
  id: string;
  speaker: string;
  text: string;
}

interface DemoAttractArenaProps {
  showFullscreenOverlay?: boolean;
  onExitFullscreenPreview?: () => void;
}

export default function DemoAttractArena({
  showFullscreenOverlay = false,
  onExitFullscreenPreview,
}: DemoAttractArenaProps) {
  const matchupIdxRef = useRef(0);
  const engineRef = useRef<CombatEngine>(
    new CombatEngine(DEMO_MATCHUPS[0][0], DEMO_MATCHUPS[0][1]),
  );
  const snapshotRef = useRef<MatchSnapshot>(engineRef.current.getSnapshot());
  const visualEventsRef = useRef<CombatEvent[]>([]);

  const [hudSnap, setHudSnap] = useState<MatchSnapshot>(() => snapshotRef.current);
  const [backend, setBackend] = useState<'webgpu' | 'webgl2' | null>(null);
  const [anchors, setAnchors] = useState<[ScreenBubbleAnchor, ScreenBubbleAnchor]>([
    { slot: 1, xPercent: 32, yPercent: 38 },
    { slot: 2, xPercent: 68, yPercent: 38 },
  ]);
  const [bubbles, setBubbles] = useState<Record<PlayerSlot, DemoBubble | null>>({
    1: null,
    2: null,
  });

  const getSnapshot = useCallback(() => snapshotRef.current, []);
  const drainVisualEvents = useCallback(() => {
    if (visualEventsRef.current.length === 0) return [];
    const copy = visualEventsRef.current;
    visualEventsRef.current = [];
    return copy;
  }, []);

  useEffect(() => {
    let tick = 0;
    const timer = setInterval(() => {
      tick += 1;
      const current = engineRef.current.getSnapshot();

      if (current.phase === 'match_over') {
        matchupIdxRef.current = (matchupIdxRef.current + 1) % DEMO_MATCHUPS.length;
        const [f1, f2] = DEMO_MATCHUPS[matchupIdxRef.current];
        engineRef.current = new CombatEngine(f1, f2);
        snapshotRef.current = engineRef.current.getSnapshot();
        setHudSnap(snapshotRef.current);
        return;
      }

      const [in1, in2] = computeDemoAiInputs(current, tick);
      const events = engineRef.current.step(in1, in2);

      // Trigger periodic Singlish demo roasts every ~4 seconds
      if (current.phase === 'fighting' && tick % 240 === 60) {
        const slot: PlayerSlot = tick % 480 === 60 ? 1 : 2;
        const roast = pickDemoRoast(tick, slot);
        const f = current.fighters[slot - 1];
        const tauntEv = engineRef.current.triggerTaunt(slot);
        if (tauntEv) events.push(tauntEv);
        const bubble: DemoBubble = {
          id: `demo-roast-${tick}`,
          speaker: FIGHTERS[f.fighterId].name,
          text: roast.text,
        };
        setBubbles((prev) => ({ ...prev, [slot]: bubble }));
        setTimeout(() => {
          setBubbles((prev) =>
            prev[slot]?.id === bubble.id ? { ...prev, [slot]: null } : prev,
          );
        }, 3000);
      }

      if (events.length > 0) {
        visualEventsRef.current.push(...events);
      }
      const nextSnap = engineRef.current.getSnapshot();
      snapshotRef.current = nextSnap;
      if (tick % 3 === 0) {
        setHudSnap(nextSnap);
      }
    }, 1000 / FPS);

    return () => clearInterval(timer);
  }, []);

  const [f1, f2] = hudSnap.fighters;
  const p1Profile = FIGHTERS[f1.fighterId];
  const p2Profile = FIGHTERS[f2.fighterId];
  const p1Pct = Math.max(0, Math.min(100, (f1.health / f1.maxHealth) * 100));
  const p2Pct = Math.max(0, Math.min(100, (f2.health / f2.maxHealth) * 100));
  const tooClose = Math.abs(anchors[0].xPercent - anchors[1].xPercent) < 20;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070517]">
      <ArenaCanvas
        getSnapshot={getSnapshot}
        drainVisualEvents={drainVisualEvents}
        onBackendReady={setBackend}
        onBubbleAnchors={setAnchors}
      />

      {/* Demo Singlish Roast Bubbles */}
      {([1, 2] as const).map((slot) => {
        const b = bubbles[slot];
        if (!b) return null;
        const raw = anchors[slot - 1];
        const leftPct =
          slot === 1
            ? tooClose
              ? Math.max(15, raw.xPercent - 8)
              : raw.xPercent
            : tooClose
              ? Math.min(85, raw.xPercent + 8)
              : raw.xPercent;
        const topPct = slot === 2 && tooClose ? Math.max(18, raw.yPercent - 4) : raw.yPercent;

        return (
          <div
            key={b.id}
            style={{ left: `${leftPct}%`, top: `${topPct}%` }}
            className="animate-bubble-pop pointer-events-none fixed z-20 w-56 -translate-x-1/2 -translate-y-full -skew-x-6 rounded-xl border-2 border-amber-300 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-3.5 py-2 text-white shadow-[0_8px_28px_rgba(244,63,94,0.6)]"
          >
            <p className="skew-x-6 text-[10px] font-black tracking-widest text-amber-300 uppercase">
              {b.speaker}
            </p>
            <p className="font-arcade skew-x-6 text-xs leading-snug text-white">“{b.text}”</p>
            <div className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-amber-300 bg-slate-900" />
          </div>
        );
      })}

      {/* Fullscreen Demo HUD Bar */}
      {showFullscreenOverlay && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto max-w-5xl px-4 pt-4">
          <div className="pointer-events-auto mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-lg border border-amber-400/60 bg-amber-500/20 px-3 py-1 font-arcade text-xs text-amber-300">
                LIVE 3D ATTRACT DEMO • AI VS AI
              </span>
              {backend && (
                <span className="rounded-lg border border-emerald-400/40 bg-emerald-950/80 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-emerald-300">
                  {backend === 'webgpu' ? 'WebGPU Active' : 'WebGL2 Fallback'}
                </span>
              )}
            </div>
            {onExitFullscreenPreview && (
              <button
                type="button"
                onClick={onExitFullscreenPreview}
                className="rounded-xl bg-gradient-to-r from-amber-400 to-rose-500 px-4 py-1.5 font-arcade text-xs text-slate-950 shadow-lg hover:brightness-110"
              >
                PLAY 1V1 ONLINE NOW →
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="-skew-x-6 overflow-hidden rounded-lg border-2 border-amber-400 bg-slate-950">
              <img
                src={getFighterPortrait(f1.fighterId)}
                alt={p1Profile.name}
                className="h-12 w-12 skew-x-6 scale-110 object-cover"
              />
            </div>

            <div className="flex-1">
              <div className="mb-1 flex justify-between text-xs font-bold">
                <span className="font-arcade text-amber-300">{p1Profile.name}</span>
                <span className="font-mono text-white">{Math.ceil(f1.health)} HP</span>
              </div>
              <div className="h-5 -skew-x-12 overflow-hidden border-2 border-white/75 bg-slate-950">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-lime-400 transition-all duration-100"
                  style={{ width: `${p1Pct}%` }}
                />
              </div>
            </div>

            <div className="rounded-lg border-2 border-amber-400/70 bg-slate-950/90 px-3 py-1 font-arcade text-xl text-white">
              {Math.ceil(hudSnap.roundTimerFrames / FPS)}
            </div>

            <div className="flex-1">
              <div className="mb-1 flex justify-between text-xs font-bold">
                <span className="font-mono text-white">{Math.ceil(f2.health)} HP</span>
                <span className="font-arcade text-cyan-300">{p2Profile.name}</span>
              </div>
              <div className="h-5 skew-x-12 overflow-hidden border-2 border-white/75 bg-slate-950">
                <div
                  className="ml-auto h-full bg-gradient-to-l from-cyan-400 to-sky-500 transition-all duration-100"
                  style={{ width: `${p2Pct}%` }}
                />
              </div>
            </div>

            <div className="skew-x-6 overflow-hidden rounded-lg border-2 border-cyan-400 bg-slate-950">
              <img
                src={getFighterPortrait(f2.fighterId)}
                alt={p2Profile.name}
                className="h-12 w-12 -skew-x-6 scale-110 object-cover"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

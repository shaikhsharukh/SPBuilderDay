'use client';

import {
  BookOpen,
  LogOut,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { FIGHTERS } from '@/game/fighters';
import { FPS } from '@/game/combatEngine';
import type { MatchSnapshot, PlayerSlot, RoastEvent } from '@/game/types';
import type { ScreenBubbleAnchor } from '@/scene/ArenaCanvas';

interface ArcadeHudProps {
  snapshot: MatchSnapshot;
  p1Handle: string;
  p2Handle: string;
  mySlot: PlayerSlot;
  roomCode: string;
  backend: 'webgpu' | 'webgl2' | null;
  activeRoasts: Record<PlayerSlot, RoastEvent | null>;
  bubbleAnchors: [ScreenBubbleAnchor, ScreenBubbleAnchor];
  compactRoasts: boolean;
  bannerText: string | null;
  graceSecondsLeft: number | null;
  muted: boolean;
  onToggleMute: () => void;
  onOpenMoveList: () => void;
  onLeaveRoom: () => void;
}

function HealthBar({
  health,
  maxHealth,
  superMeter,
  handle,
  fighterName,
  roundsWon,
  isMirror,
  alignRight,
  isMe,
}: {
  health: number;
  maxHealth: number;
  superMeter: number;
  handle: string;
  fighterName: string;
  roundsWon: number;
  isMirror: boolean;
  alignRight?: boolean;
  isMe: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (health / maxHealth) * 100));
  const superPct = Math.max(0, Math.min(100, superMeter));
  const lowHp = pct <= 28;

  return (
    <div className={`flex flex-1 flex-col ${alignRight ? 'items-end' : 'items-start'}`}>
      <div
        className={`mb-1 flex w-full items-center justify-between gap-2 text-xs font-bold ${
          alignRight ? 'flex-row-reverse' : ''
        }`}
      >
        <div className="flex items-center gap-2">
          <span className="font-arcade text-sm tracking-wide text-white">
            {handle}
          </span>
          {isMe && (
            <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">
              YOU
            </span>
          )}
          <span className="text-[11px] text-cyan-300 uppercase">
            {fighterName} {isMirror ? '(ALT)' : ''}
          </span>
        </div>

        {/* Round Win Pips */}
        <div className="flex items-center gap-1.5">
          {[0, 1].map((idx) => (
            <span
              key={idx}
              className={`h-3 w-3 rounded-full border ${
                idx < roundsWon
                  ? 'border-amber-200 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]'
                  : 'border-slate-600 bg-slate-900'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Health Track */}
      <div className="relative h-6 w-full overflow-hidden rounded-lg border-2 border-slate-300/70 bg-slate-950/90 shadow-lg">
        <div
          className={`h-full transition-all duration-150 ${
            lowHp
              ? 'bg-gradient-to-r from-rose-600 to-red-400'
              : alignRight
                ? 'ml-auto bg-gradient-to-l from-emerald-400 via-cyan-400 to-sky-500'
                : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-lime-400'
          }`}
          style={{ width: `${pct}%` }}
        />
        <span
          className={`absolute inset-y-0 flex items-center px-2.5 font-mono text-[11px] font-black text-slate-950 ${
            alignRight ? 'right-0' : 'left-0'
          }`}
        >
          {Math.ceil(health)} HP
        </span>
      </div>

      {/* Super Meter */}
      <div className="mt-1.5 flex w-4/5 items-center gap-2">
        <div className="relative h-2.5 flex-1 overflow-hidden rounded-full border border-fuchsia-400/50 bg-slate-950">
          <div
            className={`h-full transition-all duration-100 ${
              superPct >= 100
                ? 'animate-pulse bg-gradient-to-r from-amber-300 via-rose-500 to-fuchsia-400'
                : 'bg-gradient-to-r from-cyan-500 to-fuchsia-500'
            }`}
            style={{ width: `${superPct}%` }}
          />
        </div>
        <span
          className={`rounded bg-slate-950/75 px-1.5 py-0.5 font-mono text-[10px] font-extrabold uppercase ${
            superPct >= 100 ? 'animate-pulse text-amber-300' : 'text-fuchsia-300'
          }`}
        >
          {superPct >= 100 ? 'SUPER READY [O]!' : `${Math.floor(superPct)}%`}
        </span>
      </div>
    </div>
  );
}

export default function ArcadeHud({
  snapshot,
  p1Handle,
  p2Handle,
  mySlot,
  roomCode,
  backend,
  activeRoasts,
  bubbleAnchors,
  compactRoasts,
  bannerText,
  graceSecondsLeft,
  muted,
  onToggleMute,
  onOpenMoveList,
  onLeaveRoom,
}: ArcadeHudProps) {
  const [f1, f2] = snapshot.fighters;
  const f1Profile = FIGHTERS[f1.fighterId];
  const f2Profile = FIGHTERS[f2.fighterId];
  const timerSeconds = Math.ceil(snapshot.roundTimerFrames / FPS);

  const renderSpeechBubble = (slot: PlayerSlot) => {
    const roast = activeRoasts[slot];
    if (!roast) return null;

    if (compactRoasts) {
      return (
        <div
          key={roast.id}
          className={`pointer-events-none fixed top-28 z-30 max-w-xs rounded-xl border-2 border-amber-300 bg-slate-950/95 px-3.5 py-2 shadow-xl ${
            slot === 1 ? 'left-4' : 'right-4 text-right'
          }`}
        >
          <p className="text-[10px] font-bold uppercase text-amber-300">
            {roast.senderHandle} roasts:
          </p>
          <p className="font-arcade text-sm text-white">“{roast.text}”</p>
        </div>
      );
    }

    const raw1 = bubbleAnchors[0];
    const raw2 = bubbleAnchors[1];
    const tooClose = Math.abs(raw1.xPercent - raw2.xPercent) < 20;
    const anchor =
      slot === 1
        ? {
            xPercent: tooClose ? Math.max(14, raw1.xPercent - 8) : raw1.xPercent,
            yPercent: raw1.yPercent,
          }
        : {
            xPercent: tooClose ? Math.min(86, raw2.xPercent + 8) : raw2.xPercent,
            yPercent: tooClose ? Math.max(18, raw2.yPercent - 4) : raw2.yPercent,
          };

    return (
      <div
        key={roast.id}
        style={{ left: `${anchor.xPercent}%`, top: `${anchor.yPercent}%` }}
        className="animate-bubble-pop pointer-events-none fixed z-30 w-56 -translate-x-1/2 -translate-y-full rounded-2xl border-2 border-amber-300 bg-white px-3.5 py-2.5 text-slate-950 shadow-[0_6px_25px_rgba(251,191,36,0.55)]"
      >
        <p className="text-[10px] font-extrabold tracking-wider text-rose-600 uppercase">
          {roast.senderHandle}
        </p>
        <p className="font-arcade text-sm leading-snug text-slate-950">
          “{roast.text}”
        </p>
        <div className="absolute -bottom-2 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-amber-300 bg-white" />
      </div>
    );
  };

  return (
    <>
      {/* Top Status Controls & Health HUD */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 mx-auto max-w-6xl px-4 pt-3">
        {/* Utility Strip */}
        <div className="pointer-events-auto mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-slate-700 bg-slate-950/85 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
              ROOM: {roomCode}
            </span>
            {snapshot.isWarmup && (
              <span className="rounded-lg border border-cyan-400/50 bg-cyan-950/80 px-2.5 py-1 text-xs font-bold uppercase text-cyan-200">
                Solo Warm-Up — Waiting for Challenger
              </span>
            )}
            {backend && (
              <span className="rounded-lg border border-emerald-400/40 bg-emerald-950/75 px-2 py-1 font-mono text-[10px] font-bold uppercase text-emerald-300">
                {backend === 'webgpu' ? 'WebGPU Active' : 'WebGL2 Fallback'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenMoveList}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950/85 px-2.5 py-1 text-xs font-bold text-cyan-300 hover:border-cyan-400"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Moves [H]
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950/85 px-2.5 py-1 text-xs font-bold text-slate-200 hover:border-amber-400"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
              [M]
            </button>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/80 px-2.5 py-1 text-xs font-bold text-rose-200 hover:bg-rose-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave
            </button>
          </div>
        </div>

        {/* Main Arcade Health Bars & Center Clock */}
        <div className="flex items-start gap-3 sm:gap-5">
          <HealthBar
            health={f1.health}
            maxHealth={f1.maxHealth}
            superMeter={f1.superMeter}
            handle={p1Handle}
            fighterName={f1Profile.name}
            roundsWon={f1.roundsWon}
            isMirror={f1.useMirrorPalette}
            isMe={mySlot === 1}
          />

          {/* Center Round Timer */}
          <div className="flex w-20 shrink-0 flex-col items-center rounded-xl border-2 border-amber-400/70 bg-slate-950/90 py-1.5 shadow-lg">
            <span className="text-[10px] font-bold tracking-wider text-amber-300 uppercase">
              {snapshot.isWarmup ? 'PRACTICE' : `RND ${snapshot.roundNumber}`}
            </span>
            <span
              className={`font-arcade text-3xl leading-none ${
                timerSeconds <= 10 && !snapshot.isWarmup ? 'animate-pulse text-rose-400' : 'text-white'
              }`}
            >
              {snapshot.isWarmup ? '∞' : timerSeconds}
            </span>
          </div>

          <HealthBar
            health={f2.health}
            maxHealth={f2.maxHealth}
            superMeter={f2.superMeter}
            handle={snapshot.isWarmup ? 'TRAINING DUMMY' : p2Handle}
            fighterName={f2Profile.name}
            roundsWon={f2.roundsWon}
            isMirror={f2.useMirrorPalette}
            alignRight
            isMe={mySlot === 2}
          />
        </div>

        {/* Live Combo Badges */}
        <div className="mt-2 flex justify-between px-1">
          <div>
            {f1.comboCount >= 2 && (
              <div className="inline-block rounded-lg border border-amber-300 bg-rose-600/90 px-3 py-1 font-arcade text-sm text-white shadow-lg">
                {f1.comboCount} HITS! CHIO COMBO!
              </div>
            )}
          </div>
          <div>
            {f2.comboCount >= 2 && (
              <div className="inline-block rounded-lg border border-cyan-300 bg-indigo-600/90 px-3 py-1 font-arcade text-sm text-white shadow-lg">
                {f2.comboCount} HITS! SHIOK!
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Comic Singlish Roast Bubbles */}
      {renderSpeechBubble(1)}
      {renderSpeechBubble(2)}

      {/* Central Dramatic Round / KO / Callout Banner */}
      {bannerText && (
        <div className="pointer-events-none fixed inset-x-0 top-1/3 z-30 flex justify-center">
          <div className="animate-arcade-pulse rounded-2xl border-2 border-amber-300 bg-slate-950/85 px-8 py-3 font-arcade text-4xl tracking-wider text-amber-300 shadow-[0_0_40px_rgba(244,63,94,0.65)] sm:text-6xl">
            {bannerText}
          </div>
        </div>
      )}

      {/* 15-Second Opponent Disconnect Grace Banner (FR-015) */}
      {graceSecondsLeft !== null && (
        <div className="fixed inset-x-0 top-36 z-40 flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-xl border-2 border-rose-400 bg-rose-950/95 px-5 py-3 text-rose-100 shadow-2xl">
            <WifiOff className="h-5 w-5 animate-pulse text-rose-400" />
            <span className="font-bold">
              Opponent Connection Lost — Waiting to Reconnect ({graceSecondsLeft}s)...
            </span>
          </div>
        </div>
      )}

      {/* Bottom Key Legend Strip (non-blocking) */}
      <div className="pointer-events-none fixed bottom-20 left-4 z-20 hidden rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-1.5 font-mono text-[11px] text-slate-300 lg:block">
        Move: <span className="text-amber-300">WASD/Arrows</span> • Block:{' '}
        <span className="text-amber-300">K/Space</span> • Light/Heavy:{' '}
        <span className="text-amber-300">J / L</span> • Specials:{' '}
        <span className="text-amber-300">U / I</span> (or ↓↘→/↓↙← + Atk) • Super:{' '}
        <span className="text-amber-300">O</span>
      </div>
    </>
  );
}

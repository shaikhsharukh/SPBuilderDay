'use client';

import { useEffect, useState } from 'react';
import {
  Eye,
  Flame,
  Gamepad2,
  Monitor,
  Shuffle,
  Sparkles,
  Swords,
  Users,
  Zap,
} from 'lucide-react';
import DemoAttractArena from '@/components/DemoAttractArena';
import { FIGHTER_LIST, getFighterPortrait } from '@/game/fighters';
import { SINGLISH_ROASTS } from '@/game/roasts';
import { normalizeRoomCode } from '@/net/realtimeRoom';

interface LobbyScreenProps {
  handle: string;
  onChangeHandle: (h: string) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onStartQuickMatch: () => void;
  onCancelQuickMatch: () => void;
  isQuickMatching: boolean;
  statusError: string | null;
  onDismissError: () => void;
  onRandomHandle: () => void;
}

export default function LobbyScreen({
  handle,
  onChangeHandle,
  onCreateRoom,
  onJoinRoom,
  onStartQuickMatch,
  onCancelQuickMatch,
  isQuickMatching,
  statusError,
  onDismissError,
  onRandomHandle,
}: LobbyScreenProps) {
  const [joinCode, setJoinCode] = useState('');
  const [isTouchOrNarrow, setIsTouchOrNarrow] = useState(false);
  const [demoPreviewOnly, setDemoPreviewOnly] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      const coarse =
        typeof window !== 'undefined' &&
        window.matchMedia('(pointer: coarse)').matches;
      setIsTouchOrNarrow(window.innerWidth < 900 || coarse);
    };
    checkViewport();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('demo') === '1') {
        setDemoPreviewOnly(true);
      }
    }
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  if (demoPreviewOnly) {
    return (
      <div className="relative h-screen w-screen overflow-hidden bg-[#070517]">
        <DemoAttractArena
          showFullscreenOverlay
          onExitFullscreenPreview={() => setDemoPreviewOnly(false)}
        />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-y-auto px-4 py-8 text-slate-100">
      {/* Live 3D Attract-Mode Demo Fight Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <DemoAttractArena />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070517]/50 via-[#070517]/35 to-[#070517]/75" />
      </div>
      <div className="arcade-scanlines pointer-events-none fixed inset-0 z-0" />

      <div className="relative z-10 mx-auto max-w-6xl space-y-8">
        {/* Top Badge Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-950/75 px-3.5 py-1 text-xs font-bold tracking-wider text-cyan-300 uppercase backdrop-blur">
            <Zap className="h-3.5 w-3.5 text-amber-400" />
            1v1 Online 3D Fighter • Three.js WebGPU + Supabase Realtime
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoPreviewOnly(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/60 bg-amber-500/20 px-3.5 py-1 text-xs font-bold tracking-wider text-amber-300 uppercase transition hover:bg-amber-500/35"
            >
              <Eye className="h-3.5 w-3.5" />
              Watch 3D Fight Demo
            </button>
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/40 bg-rose-950/75 px-3.5 py-1 text-xs font-bold tracking-wider text-rose-300 uppercase backdrop-blur">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              Builder Day Singapore
            </div>
          </div>
        </div>

        {/* Desktop Recommended Notice (FR-017) */}
        {isTouchOrNarrow && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-400/50 bg-amber-950/60 p-4 text-sm text-amber-100">
            <Monitor className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <p className="font-bold uppercase tracking-wide text-amber-300">
                Desktop Keyboard Recommended for Combat
              </p>
              <p className="text-amber-100/90">
                v1 matches use desktop keyboard controls (WASD/Arrows + J/L/U/I/O). You can still preview fighters and roasts here, or switch to a laptop/desktop to duel!
              </p>
            </div>
          </div>
        )}

        {/* Error / Room Full Banner */}
        {statusError && (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-rose-500 bg-rose-950/80 px-5 py-3.5 text-rose-100 shadow-lg shadow-rose-950/50">
            <div className="flex items-center gap-3">
              <Users className="h-5 w-5 shrink-0 text-rose-400" />
              <span className="font-semibold">{statusError}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="rounded-lg border border-rose-400/50 px-3 py-1 text-xs font-bold uppercase hover:bg-rose-900"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Hero Header */}
        <div className="text-center space-y-3">
          <p className="text-xs font-bold tracking-[0.35em] text-amber-400 uppercase">
            HAWKER SKY-ARENA SHOWDOWN • STRICTLY 2-PLAYER 1V1
          </p>
          <h1 className="font-arcade bg-gradient-to-r from-amber-300 via-rose-400 to-cyan-300 bg-clip-text text-5xl tracking-wider text-transparent drop-shadow-[0_4px_24px_rgba(244,63,94,0.45)] sm:text-7xl">
            KOPI KOMBAT
          </h1>
          <p className="mx-auto max-w-2xl text-base text-slate-300 sm:text-lg">
            Throw Street-Fighter specials in 3D, unleash{' '}
            <span className="font-bold text-amber-300">24+ authentic Singlish roasts</span>{' '}
            mid-combo, and settle scores across a glowing Singapore skyline.
          </p>
        </div>

        {/* Player Handle + Match Entry Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Handle & Entry Actions */}
          <div className="space-y-5 rounded-2xl border border-indigo-500/35 bg-slate-950/80 p-6 shadow-2xl shadow-indigo-950/50 backdrop-blur lg:col-span-7">
            <div>
              <label
                htmlFor="arcade-handle"
                className="mb-2 block text-xs font-bold tracking-wider text-cyan-300 uppercase"
              >
                Your Fighter Handle (Guest Instant Play)
              </label>
              <div className="flex gap-2">
                <input
                  id="arcade-handle"
                  type="text"
                  maxLength={18}
                  value={handle}
                  onChange={(e) => onChangeHandle(e.target.value)}
                  placeholder="Enter SG arcade tag..."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 font-mono text-base font-bold text-white outline-none transition focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={onRandomHandle}
                  title="Random Singlish Tag"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-xs font-bold uppercase text-amber-300 transition hover:border-amber-400 hover:bg-slate-800"
                >
                  <Shuffle className="h-4 w-4" />
                  Random
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Create Private Match */}
              <button
                type="button"
                onClick={onCreateRoom}
                disabled={isQuickMatching}
                className="group relative flex flex-col items-start justify-between rounded-2xl border border-amber-400/50 bg-gradient-to-br from-amber-500/20 via-rose-500/15 to-slate-900 p-5 text-left transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-lg hover:shadow-amber-500/20 disabled:opacity-50"
              >
                <div className="mb-3 inline-flex rounded-xl bg-amber-400/20 p-2.5 text-amber-300">
                  <Swords className="h-6 w-6" />
                </div>
                <div>
                  <div className="font-arcade text-xl tracking-wide text-amber-300">
                    CREATE 1V1 ROOM
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    Get a shareable room code & link. Warm up on the 3D dummy while waiting!
                  </p>
                </div>
              </button>

              {/* Quick Match */}
              {!isQuickMatching ? (
                <button
                  type="button"
                  onClick={onStartQuickMatch}
                  className="group relative flex flex-col items-start justify-between rounded-2xl border border-cyan-400/50 bg-gradient-to-br from-cyan-500/20 via-indigo-500/15 to-slate-900 p-5 text-left transition hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-lg hover:shadow-cyan-500/20"
                >
                  <div className="mb-3 inline-flex rounded-xl bg-cyan-400/20 p-2.5 text-cyan-300">
                    <Zap className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="font-arcade text-xl tracking-wide text-cyan-300">
                      QUICK MATCH
                    </div>
                    <p className="mt-1 text-xs text-slate-300">
                      Auto-pair instantly via Supabase Realtime with another waiting challenger.
                    </p>
                  </div>
                </button>
              ) : (
                <div className="flex flex-col justify-between rounded-2xl border border-cyan-400 bg-cyan-950/60 p-5">
                  <div className="flex items-center gap-2 text-cyan-300">
                    <Sparkles className="h-5 w-5 animate-spin" />
                    <span className="font-arcade text-sm tracking-wider uppercase">
                      Finding Challenger...
                    </span>
                  </div>
                  <p className="my-2 text-xs text-cyan-100/80">
                    Waiting on live Quick Match lobby. Tip: open a 2nd browser window to test 1v1!
                  </p>
                  <button
                    type="button"
                    onClick={onCancelQuickMatch}
                    className="rounded-lg border border-cyan-400/50 bg-slate-900/80 px-3 py-1.5 text-xs font-bold uppercase text-cyan-200 hover:bg-slate-800"
                  >
                    Cancel Search
                  </button>
                </div>
              )}
            </div>

            {/* Join by Code */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleaned = normalizeRoomCode(joinCode);
                if (cleaned.length >= 4) onJoinRoom(cleaned);
              }}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-4"
            >
              <label
                htmlFor="room-code-input"
                className="mb-2 block text-xs font-bold tracking-wider text-slate-300 uppercase"
              >
                Or Join Challenger Room Code (Max 2 Players)
              </label>
              <div className="flex gap-2">
                <input
                  id="room-code-input"
                  type="text"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                  placeholder="e.g. KOP188"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 font-mono text-lg font-bold tracking-widest text-amber-300 uppercase outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={normalizeRoomCode(joinCode).length < 4 || isQuickMatching}
                  className="shrink-0 rounded-xl bg-rose-600 px-6 py-2.5 font-arcade text-sm tracking-wider text-white transition hover:bg-rose-500 disabled:opacity-40"
                >
                  JOIN DUEL
                </button>
              </div>
            </form>
          </div>

          {/* Right: Roster & Singlish Preview */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-fuchsia-500/30 bg-slate-950/80 p-6 backdrop-blur lg:col-span-5">
            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="font-arcade text-sm tracking-wider text-fuchsia-300 uppercase">
                  3 Singapore Fighters
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400">
                  <Gamepad2 className="h-3.5 w-3.5" />
                  Keys + Quarter-Circle Motions
                </span>
              </div>
              <div className="space-y-2.5">
                {FIGHTER_LIST.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-2"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={getFighterPortrait(f.id)}
                        alt={f.name}
                        className="h-11 w-11 shrink-0 rounded-lg border border-amber-400/50 object-cover"
                      />
                      <div>
                        <span className="font-arcade text-sm text-white">{f.name}</span>
                        <p className="text-xs text-slate-400">
                          {f.archetype} • {f.district}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-md bg-slate-800 px-2 py-1 font-mono text-[11px] font-bold text-amber-300">
                      {f.moves.find((m) => m.slot === 'super')?.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Sample Singlish Roasts */}
            <div className="rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-950/35 to-rose-950/25 p-4">
              <div className="mb-2 text-xs font-bold tracking-wider text-amber-300 uppercase">
                Live Singlish Roast Arsenal ({SINGLISH_ROASTS.length} Burns + Arcade Stings)
              </div>
              <div className="space-y-1.5 text-xs font-semibold text-slate-100">
                <p>“Walao eh! Block button spoil or forgot pay bill?!”</p>
                <p>“Abuden?! Stand there wait for GrabFood ah?!”</p>
                <p>“Tapaoed! Go eat chicken rice cool down!”</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

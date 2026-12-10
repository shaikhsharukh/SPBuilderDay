'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Check, Copy, Dumbbell, Flame, LogOut, Swords, Users } from 'lucide-react';
import { FIGHTERS, FIGHTER_LIST, getFighterPortrait } from '@/game/fighters';
import { getSignatureRoastsForFighter } from '@/game/roasts';
import type { FighterId, PlayerSlot, RoomParticipant } from '@/game/types';

const FighterPreviewCanvas = dynamic(
  () => import('@/scene/FighterPreviewCanvas'),
  { ssr: false },
);

interface FighterSelectProps {
  roomCode: string;
  mySlot: PlayerSlot;
  participants: RoomParticipant[];
  selectedFighter: FighterId;
  isReady: boolean;
  noticeText?: string | null;
  onSelectFighter: (id: FighterId) => void;
  onToggleReady: () => void;
  onEnterWarmup: () => void;
  onPreviewRoast: (text: string, fighterId: FighterId, roastId?: string) => void;
  onLeaveRoom: () => void;
}

export default function FighterSelect({
  roomCode,
  mySlot,
  participants,
  selectedFighter,
  isReady,
  noticeText,
  onSelectFighter,
  onToggleReady,
  onEnterWarmup,
  onPreviewRoast,
  onLeaveRoom,
}: FighterSelectProps) {
  const [copied, setCopied] = useState(false);

  const profile = FIGHTERS[selectedFighter];
  const p1 = participants.find((p) => p.slot === 1);
  const p2 = participants.find((p) => p.slot === 2);
  const opponentConnected = Boolean(p1 && p2);
  const isMirror = Boolean(p1 && p2 && p1.fighterId === p2.fighterId && mySlot === 2);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?room=${roomCode}`
      : `/?room=${roomCode}`;

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure in insecure contexts
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#1e1b4b_0%,_#070517_70%)] px-4 py-6 text-slate-100">
      <div className="mx-auto max-w-6xl space-y-5">
        {noticeText && (
          <div className="rounded-xl border border-amber-300 bg-amber-500/20 px-4 py-2.5 text-center font-arcade text-sm tracking-wide text-amber-300">
            {noticeText}
          </div>
        )}
        {/* Room Header + Invite Link */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-500/35 bg-slate-950/80 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-arcade text-lg text-amber-300">
              ROOM {roomCode}
            </span>
            <button
              type="button"
              onClick={copyInvite}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-cyan-950/60 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-900/60"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Invite Link Copied!' : 'Copy Invite Link'}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-xs font-bold">
              <Users className="h-3.5 w-3.5 text-emerald-400" />
              {participants.length}/2 Fighters Connected
            </span>
            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/70 px-3 py-1.5 text-xs font-bold text-rose-200 hover:bg-rose-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave
            </button>
          </div>
        </div>

        {/* P1 vs P2 Status Strip */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
              p1?.ready
                ? 'border-emerald-400 bg-emerald-950/40'
                : 'border-amber-400/40 bg-slate-950/80'
            }`}
          >
            <div>
              <p className="text-[11px] font-bold uppercase text-amber-300">
                Player 1 {mySlot === 1 ? '(YOU)' : ''}
              </p>
              <p className="font-arcade text-lg text-white">
                {p1?.handle ?? 'Connecting...'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-cyan-300">
                {p1 ? FIGHTERS[p1.fighterId].name : '—'}
              </p>
              <p className="text-[11px] font-bold uppercase text-emerald-300">
                {p1?.ready ? 'LOCKED IN!' : 'Picking...'}
              </p>
            </div>
          </div>

          <div
            className={`flex items-center justify-between rounded-xl border px-4 py-3 ${
              p2?.ready
                ? 'border-emerald-400 bg-emerald-950/40'
                : 'border-cyan-400/40 bg-slate-950/80'
            }`}
          >
            <div>
              <p className="text-[11px] font-bold uppercase text-cyan-300">
                Player 2 {mySlot === 2 ? '(YOU)' : ''}
              </p>
              <p className="font-arcade text-lg text-white">
                {p2 ? p2.handle : 'Waiting for Challenger...'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold text-amber-300">
                {p2 ? `${FIGHTERS[p2.fighterId].name}${p1?.fighterId === p2.fighterId ? ' (ALT)' : ''}` : 'Share code'}
              </p>
              <p className="text-[11px] font-bold uppercase text-emerald-300">
                {p2 ? (p2.ready ? 'LOCKED IN!' : 'Picking...') : 'Open Slot'}
              </p>
            </div>
          </div>
        </div>

        {/* Main 3D Preview + Roster + Move List */}
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left: 3D Fighter Model & Stats */}
          <div className="flex flex-col justify-between rounded-2xl border border-cyan-400/35 bg-slate-950/85 p-5 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
                    {profile.archetype} • {profile.district}
                  </span>
                  <h2 className="font-arcade mt-1 text-3xl text-white">
                    {profile.name}
                  </h2>
                  <p className="text-xs text-slate-400">{profile.bio}</p>
                </div>
                <img
                  src={getFighterPortrait(selectedFighter)}
                  alt={profile.name}
                  className="h-16 w-16 shrink-0 rounded-xl border-2 border-amber-400/70 object-cover shadow-lg"
                />
              </div>

              <div className="my-3 h-64 w-full overflow-hidden rounded-xl border border-slate-800 bg-[radial-gradient(circle_at_center,_#1e1b4b_0%,_#070517_80%)]">
                <FighterPreviewCanvas fighterId={selectedFighter} useMirror={isMirror} />
              </div>

              {/* Attribute Bars */}
              <div className="space-y-2 text-xs">
                {(['speed', 'power', 'reach'] as const).map((stat) => (
                  <div key={stat} className="flex items-center gap-3">
                    <span className="w-14 font-bold uppercase text-slate-400">{stat}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500"
                        style={{ width: `${profile.stats[stat] * 10}%` }}
                      />
                    </div>
                    <span className="w-6 text-right font-mono font-bold text-amber-300">
                      {profile.stats[stat]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Fighter Selection Buttons */}
            <div className="mt-4 grid grid-cols-3 gap-2">
              {FIGHTER_LIST.map((f) => {
                const active = f.id === selectedFighter;
                return (
                  <button
                    key={f.id}
                    type="button"
                    disabled={isReady}
                    onClick={() => onSelectFighter(f.id)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-amber-300 bg-amber-500/20 shadow-md shadow-amber-500/20'
                        : 'border-slate-800 bg-slate-900/90 hover:border-slate-600'
                    } disabled:opacity-60`}
                  >
                    <div className="flex items-center gap-2">
                      <img
                        src={getFighterPortrait(f.id)}
                        alt={f.name}
                        className="h-8 w-8 shrink-0 rounded-md border border-slate-600 object-cover"
                      />
                      <div>
                        <span className="block font-arcade text-xs leading-tight text-white">
                          {f.name}
                        </span>
                        <span className="text-[10px] text-slate-400">{f.archetype}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Move List & Signature Roasts */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-fuchsia-400/30 bg-slate-950/85 p-5 lg:col-span-7">
            <div>
              <h3 className="font-arcade mb-3 text-base tracking-wider text-cyan-300 uppercase">
                {profile.name} — Signature Moveset
              </h3>
              <div className="space-y-2">
                {profile.moves.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                            m.category === 'super'
                              ? 'bg-rose-500 text-white'
                              : m.category === 'special'
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-cyan-500/20 text-cyan-300'
                          }`}
                        >
                          {m.category}
                        </span>
                        <span className="font-arcade text-sm text-white">{m.name}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400">{m.description}</p>
                    </div>
                    <div className="shrink-0 text-right font-mono text-xs">
                      <div className="font-bold text-cyan-300">{m.accessibleInput}</div>
                      {m.motionInput && (
                        <div className="text-[10px] text-amber-300">{m.motionInput}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Signature Roasts Preview */}
              <div className="mt-4">
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-300 uppercase">
                  <Flame className="h-3.5 w-3.5 text-rose-400" />
                  Signature Singlish Roasts (Click to Audition)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {getSignatureRoastsForFighter(selectedFighter).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => onPreviewRoast(r.text, selectedFighter, r.id)}
                      className="rounded-xl border border-amber-400/30 bg-amber-950/30 px-3 py-2 text-left text-xs transition hover:border-amber-300"
                    >
                      <span className="font-bold text-white">“{r.text}”</span>
                      <span className="block text-[10px] text-amber-200/75">{r.subtext}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Ready / Warm-Up Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
              {!opponentConnected ? (
                <button
                  type="button"
                  onClick={onEnterWarmup}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-400 bg-cyan-500/20 px-5 py-3 font-arcade text-sm tracking-wide text-cyan-200 transition hover:bg-cyan-500/30"
                >
                  <Dumbbell className="h-5 w-5" />
                  PRACTICE IN 3D WARM-UP WHILE WAITING
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleReady}
                  className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-arcade text-base tracking-wider transition ${
                    isReady
                      ? 'border border-emerald-300 bg-emerald-500 text-slate-950'
                      : 'bg-gradient-to-r from-amber-400 via-rose-500 to-fuchsia-500 text-white shadow-lg shadow-rose-500/30 hover:brightness-110'
                  }`}
                >
                  <Swords className="h-5 w-5" />
                  {isReady ? 'LOCKED IN! WAITING FOR OPPONENT...' : 'LOCK IN FIGHTER & FIGHT!'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { X, Zap } from 'lucide-react';
import { FIGHTERS } from '@/game/fighters';
import type { FighterId } from '@/game/types';

interface MoveListModalProps {
  fighterId: FighterId;
  onClose: () => void;
}

export default function MoveListModal({ fighterId, onClose }: MoveListModalProps) {
  const fighter = FIGHTERS[fighterId];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-2xl rounded-2xl border border-cyan-400/50 bg-[#0b0924] p-6 shadow-2xl shadow-cyan-950/60">
        <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <p className="text-xs font-bold tracking-widest text-cyan-300 uppercase">
              Command List & Combos
            </p>
            <h2 className="font-arcade text-2xl text-white">
              {fighter.name} — <span className="text-amber-300">{fighter.archetype}</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:border-rose-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Universal Controls */}
        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-xs sm:grid-cols-4">
          <div>
            <span className="font-mono font-bold text-amber-300">A / D or ← / →</span>
            <p className="text-slate-400">Move / Back Guard</p>
          </div>
          <div>
            <span className="font-mono font-bold text-amber-300">W / S or ↑ / ↓</span>
            <p className="text-slate-400">Jump / Crouch</p>
          </div>
          <div>
            <span className="font-mono font-bold text-amber-300">K or Space</span>
            <p className="text-slate-400">Dedicated Block</p>
          </div>
          <div>
            <span className="font-mono font-bold text-amber-300">1–4 / R / T</span>
            <p className="text-slate-400">Singlish Roasts</p>
          </div>
        </div>

        {/* Fighter Moves */}
        <div className="space-y-2.5">
          {fighter.moves.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      m.category === 'super'
                        ? 'bg-rose-500 text-white'
                        : m.category === 'special'
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-cyan-500/20 text-cyan-300'
                    }`}
                  >
                    {m.category}
                  </span>
                  <span className="font-arcade text-base text-white">{m.name}</span>
                  <span className="text-xs italic text-amber-300/90">({m.singlishName})</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">{m.description}</p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <div className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-slate-950 px-2.5 py-1 font-mono text-xs font-bold text-cyan-300">
                  <Zap className="h-3 w-3 text-amber-400" />
                  {m.accessibleInput}
                </div>
                {m.motionInput && (
                  <p className="mt-1 font-mono text-[11px] text-amber-300/90">
                    Motion: {m.motionInput}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-cyan-500 px-5 py-2 font-arcade text-sm text-slate-950 hover:bg-cyan-400"
          >
            BACK TO ARENA [H]
          </button>
        </div>
      </div>
    </div>
  );
}

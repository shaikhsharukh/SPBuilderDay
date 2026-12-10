'use client';

import { Flame, MessageSquareQuote, Sparkles } from 'lucide-react';
import {
  ROAST_CATEGORY_HOTKEYS,
  SINGLISH_ROASTS,
  getSignatureRoastsForFighter,
} from '@/game/roasts';
import type { FighterId, RoastCategory, SinglishRoast } from '@/game/types';

interface RoastBarProps {
  myFighterId: FighterId;
  contextualRoast: SinglishRoast | null;
  cooldownRemainingMs: number;
  compactMode: boolean;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  onToggleCompact: () => void;
  onFireRoast: (roast: SinglishRoast) => void;
  onFireCategory: (category: RoastCategory) => void;
}

export default function RoastBar({
  myFighterId,
  contextualRoast,
  cooldownRemainingMs,
  compactMode,
  drawerOpen,
  onToggleDrawer,
  onToggleCompact,
  onFireRoast,
  onFireCategory,
}: RoastBarProps) {
  const onCooldown = cooldownRemainingMs > 0;
  const sigRoasts = getSignatureRoastsForFighter(myFighterId);

  return (
    <div className="pointer-events-auto flex flex-col items-center gap-2">
      {/* Contextual Milestone Roast Prompt (FR-012) */}
      {contextualRoast && (
        <button
          type="button"
          disabled={onCooldown}
          onClick={() => onFireRoast(contextualRoast)}
          className="animate-arcade-pulse flex items-center gap-2 rounded-full border border-amber-300 bg-gradient-to-r from-amber-500 to-rose-500 px-4 py-1 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-500/30 disabled:opacity-60"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>PRESS [R] ROAST: “{contextualRoast.text}”</span>
        </button>
      )}

      {/* Expanded Roast Picker Drawer */}
      {drawerOpen && (
        <div className="w-[min(92vw,700px)] rounded-2xl border border-amber-400/50 bg-[#0b0924]/95 p-4 shadow-2xl backdrop-blur">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-arcade text-xs tracking-wider text-amber-300 uppercase">
              Singlish Roast Wheel ({SINGLISH_ROASTS.length} Lines)
            </span>
            <button
              type="button"
              onClick={onToggleDrawer}
              className="text-xs font-bold text-slate-400 hover:text-white"
            >
              Close [T]
            </button>
          </div>
          <div className="grid max-h-52 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {[...sigRoasts, ...SINGLISH_ROASTS.filter((r) => r.category !== 'signature')].map(
              (r) => (
                <button
                  key={r.id}
                  type="button"
                  disabled={onCooldown}
                  onClick={() => {
                    onFireRoast(r);
                    onToggleDrawer();
                  }}
                  className="rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-left transition hover:border-amber-400 hover:bg-slate-800 disabled:opacity-45"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{r.text}</span>
                    <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                      {r.category}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{r.subtext}</p>
                </button>
              ),
            )}
          </div>
        </div>
      )}

      {/* Quick-Fire Roast Dock */}
      <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-slate-700/80 bg-slate-950/85 px-3 py-2 shadow-xl backdrop-blur">
        <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold uppercase text-amber-300">
          <Flame className="h-3.5 w-3.5 text-rose-400" />
          Roast:
        </span>

        {ROAST_CATEGORY_HOTKEYS.map((item) => (
          <button
            key={item.key}
            type="button"
            disabled={onCooldown}
            onClick={() => onFireCategory(item.category)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-bold text-slate-100 transition hover:border-amber-400 hover:text-amber-300 disabled:opacity-40"
          >
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
              {item.key}
            </kbd>
            {item.label}
          </button>
        ))}

        <button
          type="button"
          disabled={onCooldown}
          onClick={() => onFireCategory('signature')}
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/50 px-2.5 py-1 text-xs font-bold text-rose-200 transition hover:border-rose-400 disabled:opacity-40"
        >
          <kbd className="rounded bg-rose-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
            R
          </kbd>
          Signature
        </button>

        <button
          type="button"
          onClick={onToggleDrawer}
          className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-950/40 px-2.5 py-1 text-xs font-bold text-cyan-200 hover:border-cyan-400"
        >
          <MessageSquareQuote className="h-3.5 w-3.5" />
          All [T]
        </button>

        <button
          type="button"
          onClick={onToggleCompact}
          title="Toggle Compact Roast Mode [N]"
          className={`rounded-lg border px-2 py-1 text-[11px] font-bold uppercase ${
            compactMode
              ? 'border-emerald-400 bg-emerald-950/60 text-emerald-300'
              : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
          }`}
        >
          Compact [N]
        </button>

        {onCooldown && (
          <span className="ml-1 rounded-md bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
            {(cooldownRemainingMs / 1000).toFixed(1)}s
          </span>
        )}
      </div>
    </div>
  );
}

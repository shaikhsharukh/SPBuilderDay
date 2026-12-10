'use client';

import { Flame, RefreshCw, RotateCcw, Trophy } from 'lucide-react';
import { FIGHTERS, getFighterPortrait } from '@/game/fighters';
import type { MatchSnapshot, PlayerSlot, RoomParticipant } from '@/game/types';

interface PostMatchModalProps {
  snapshot: MatchSnapshot;
  participants: RoomParticipant[];
  mySlot: PlayerSlot;
  onVoteRematch: () => void;
  onChangeFighter: () => void;
  onLeaveRoom: () => void;
}

export default function PostMatchModal({
  snapshot,
  participants,
  mySlot,
  onVoteRematch,
  onChangeFighter,
  onLeaveRoom,
}: PostMatchModalProps) {
  const [f1, f2] = snapshot.fighters;
  const p1 = participants.find((p) => p.slot === 1);
  const p2 = participants.find((p) => p.slot === 2);

  const winnerSlot = snapshot.winnerSlot;
  const winnerHandle =
    winnerSlot === 1
      ? p1?.handle ?? 'Player 1'
      : winnerSlot === 2
        ? p2?.handle ?? 'Player 2'
        : 'Draw';
  const winnerFighterName =
    winnerSlot === 1
      ? FIGHTERS[f1.fighterId].name
      : winnerSlot === 2
        ? FIGHTERS[f2.fighterId].name
        : 'Double KO';

  const me = participants.find((p) => p.slot === mySlot);
  const opponent = participants.find((p) => p.slot && p.slot !== mySlot);
  const myWon = winnerSlot === mySlot;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl rounded-2xl border-2 border-amber-400 bg-[#0b0924]/95 p-6 text-center shadow-[0_0_60px_rgba(251,191,36,0.35)]">
        {winnerSlot !== 'draw' && winnerSlot !== null ? (
          <img
            src={getFighterPortrait(winnerSlot === 1 ? f1.fighterId : f2.fighterId)}
            alt={winnerFighterName}
            className="mx-auto mb-3 h-24 w-24 rounded-2xl border-2 border-amber-300 object-cover shadow-[0_0_25px_rgba(251,191,36,0.55)]"
          />
        ) : (
          <div className="mx-auto mb-3 inline-flex rounded-full border border-amber-300/60 bg-amber-400/20 p-3 text-amber-300">
            <Trophy className="h-8 w-8" />
          </div>
        )}

        <p className="text-xs font-bold tracking-[0.25em] text-cyan-300 uppercase">
          {snapshot.resultType === 'forfeit'
            ? 'FORFEIT VICTORY'
            : myWon
              ? 'SHIOK! YOU TAPAOED THEM!'
              : 'PAISEH! KENA WHACK!'}
        </p>
        <h2 className="font-arcade mt-1 text-4xl text-amber-300">
          {winnerHandle} WINS!
        </h2>
        <p className="mt-1 text-sm font-semibold text-slate-300">
          {winnerFighterName} • Final Score {f1.roundsWon} – {f2.roundsWon}
        </p>

        {/* Match Stats Breakdown (FR-016) */}
        <div className="mt-5 grid grid-cols-2 gap-3 text-left">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
            <p className="font-arcade text-sm text-amber-300">
              {p1?.handle ?? 'Player 1'}
            </p>
            <p className="text-xs text-slate-400">{FIGHTERS[f1.fighterId].name}</p>
            <div className="mt-2 space-y-1 font-mono text-xs text-slate-200">
              <div>Rounds Won: {f1.roundsWon}</div>
              <div>Max Combo: {f1.maxComboMatch} Hits</div>
              <div>Specials Landed: {f1.specialsLandedMatch}</div>
              <div>Roasts Fired: {f1.roastsFiredMatch}</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5">
            <p className="font-arcade text-sm text-cyan-300">
              {p2?.handle ?? 'Player 2'}
            </p>
            <p className="text-xs text-slate-400">{FIGHTERS[f2.fighterId].name}</p>
            <div className="mt-2 space-y-1 font-mono text-xs text-slate-200">
              <div>Rounds Won: {f2.roundsWon}</div>
              <div>Max Combo: {f2.maxComboMatch} Hits</div>
              <div>Specials Landed: {f2.specialsLandedMatch}</div>
              <div>Roasts Fired: {f2.roastsFiredMatch}</div>
            </div>
          </div>
        </div>

        {/* Opponent Vote Status */}
        {opponent && (
          <p className="mt-4 text-xs font-semibold text-cyan-200">
            {opponent.rematchVote === 'rematch'
              ? `${opponent.handle} wants a REMATCH!`
              : opponent.rematchVote === 'change_fighter'
                ? `${opponent.handle} wants to CHANGE FIGHTER.`
                : `Waiting for ${opponent.handle}...`}
          </p>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {opponent && (
            <button
              type="button"
              onClick={onVoteRematch}
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 font-arcade text-sm transition ${
                me?.rematchVote === 'rematch'
                  ? 'border border-emerald-300 bg-emerald-500 text-slate-950'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              }`}
            >
              <RefreshCw className="h-4 w-4" />
              {me?.rematchVote === 'rematch' ? 'WAITING FOR OPPONENT...' : 'REMATCH'}
            </button>
          )}

          <button
            type="button"
            onClick={onChangeFighter}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/50 bg-cyan-950/60 px-4 py-2.5 font-arcade text-sm text-cyan-200 hover:border-cyan-300"
          >
            <Flame className="h-4 w-4" />
            CHANGE FIGHTER
          </button>

          <button
            type="button"
            onClick={onLeaveRoom}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 font-arcade text-sm text-slate-300 hover:border-rose-400 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
            LOBBY
          </button>
        </div>
      </div>
    </div>
  );
}

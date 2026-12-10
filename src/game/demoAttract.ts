import { createEmptyInputState } from './inputBuffer';
import { SINGLISH_ROASTS } from './roasts';
import type {
  FighterId,
  FighterSimState,
  MatchSnapshot,
  PlayerInputState,
  PlayerSlot,
  SinglishRoast,
} from './types';

export const DEMO_MATCHUPS: Array<[FighterId, FighterId]> = [
  ['uncle-kopi', 'ah-beng'],
  ['ah-beng', 'makcik-thunder'],
  ['makcik-thunder', 'uncle-kopi'],
];

function computeSingleAiInput(
  self: FighterSimState,
  opp: FighterSimState,
  tick: number,
  slotSeed: number,
): PlayerInputState {
  const input = createEmptyInputState(tick);
  const dx = opp.x - self.x;
  const dist = Math.abs(dx);
  const towardRight = dx > 0;
  const phaseWave = (tick + slotSeed * 37) % 180;

  // Launch Super when meter is full and within strike range
  if (self.superMeter >= 100 && dist < 3.4 && phaseWave % 25 === 0) {
    input.superMove = true;
    return input;
  }

  // React to incoming projectile by jumping or blocking
  if (opp.state === 'active' && dist > 3.2 && phaseWave % 40 < 14) {
    if (phaseWave % 2 === 0) input.up = true;
    else input.block = true;
    return input;
  }

  // Far range: advance and fire special1 (projectile / blitz dash)
  if (dist > 3.2) {
    if (towardRight) input.right = true;
    else input.left = true;
    if (phaseWave === 20 || phaseWave === 110) {
      input.special1 = true;
    }
    return input;
  }

  // Mid range: mix pokes, special2, and brief guard
  if (dist > 1.85) {
    if (phaseWave < 60) {
      if (towardRight) input.right = true;
      else input.left = true;
    } else if (phaseWave < 90) {
      input.block = true;
    }
    if (phaseWave === 35 || phaseWave === 145) input.heavy = true;
    if (phaseWave === 75) input.special2 = true;
    if (phaseWave === 165) input.special1 = true;
    return input;
  }

  // Close range: brisk combo exchange + guard breaks
  if (phaseWave % 45 === 10) input.light = true;
  else if (phaseWave % 45 === 22) input.heavy = true;
  else if (phaseWave % 70 === 40) input.special2 = true;
  else if (phaseWave > 135 && phaseWave < 165) input.block = true;
  else if (phaseWave === 170) {
    // Backstep briefly for spacing
    if (towardRight) input.left = true;
    else input.right = true;
  }

  return input;
}

export function computeDemoAiInputs(
  snapshot: MatchSnapshot,
  tick: number,
): [PlayerInputState, PlayerInputState] {
  const [f1, f2] = snapshot.fighters;
  return [
    computeSingleAiInput(f1, f2, tick, 1),
    computeSingleAiInput(f2, f1, tick, 2),
  ];
}

export function pickDemoRoast(tick: number, slot: PlayerSlot): SinglishRoast {
  const pool = SINGLISH_ROASTS;
  const idx = Math.abs(Math.floor(tick / 90) + slot * 5) % pool.length;
  return pool[idx];
}

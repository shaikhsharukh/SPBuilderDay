import { describe, expect, it } from 'vitest';
import {
  CombatEngine,
  INTRO_FRAMES,
  ROUND_OVER_FRAMES,
  ROUND_SECONDS,
  FPS,
} from '@/game/combatEngine';
import { createEmptyInputState } from '@/game/inputBuffer';

function stepMany(
  engine: CombatEngine,
  frames: number,
  p1 = createEmptyInputState(),
  p2 = createEmptyInputState(),
) {
  const allEvents = [];
  for (let i = 0; i < frames; i += 1) {
    allEvents.push(...engine.step(p1, p2));
  }
  return allEvents;
}

describe('CombatEngine 60Hz Deterministic Simulation', () => {
  it('enforces mirror palette automatically when both pick same fighter', () => {
    const engine = new CombatEngine('uncle-kopi', 'uncle-kopi');
    const snap = engine.getSnapshot();
    expect(snap.fighters[0].useMirrorPalette).toBe(false);
    expect(snap.fighters[1].useMirrorPalette).toBe(true);
  });

  it('resolves hit damage, combo counter, block chip mitigation, and super meter gain', () => {
    const engine = new CombatEngine('uncle-kopi', 'ah-beng');
    stepMany(engine, INTRO_FRAMES + 1); // Enter fighting phase

    // Move fighters into melee range
    const walkRight = { ...createEmptyInputState(), right: true };
    const walkLeft = { ...createEmptyInputState(), left: true };
    stepMany(engine, 40, walkRight, walkLeft);

    // P1 throws Heavy kick unblocked
    const heavyPress = { ...createEmptyInputState(), heavy: true };
    engine.step(heavyPress, createEmptyInputState());
    const events = stepMany(engine, 36);
    const hitEv = events.find((e) => e.type === 'hit');
    expect(hitEv).toBeTruthy();

    const afterHit = engine.getSnapshot();
    expect(afterHit.fighters[1].health).toBeLessThan(afterHit.fighters[1].maxHealth);
    expect(afterHit.fighters[0].superMeter).toBeGreaterThan(0);

    // Now P2 guards against P1 Special 1 (projectile) -> takes chip damage and block event
    const hpBeforeBlock = afterHit.fighters[1].health;
    engine.step({ ...createEmptyInputState(), special1: true }, { ...createEmptyInputState(), block: true });
    const blockEvents = stepMany(engine, 30, createEmptyInputState(), {
      ...createEmptyInputState(),
      block: true,
    });
    expect(blockEvents.some((e) => e.type === 'block')).toBe(true);
    const afterBlock = engine.getSnapshot();
    expect(hpBeforeBlock - afterBlock.fighters[1].health).toBe(24); // Kopi-O Hadou chipDamage
  });

  it('completes best-of-3 rounds cleanly on KOs', () => {
    const engine = new CombatEngine('makcik-thunder', 'ah-beng');
    stepMany(engine, INTRO_FRAMES + 1);

    // Put P2 low HP and KO Round 1
    let snap = engine.getSnapshot();
    snap.fighters[1].x = -1.2;
    snap.fighters[0].x = -2.4;
    snap.fighters[1].health = 50;
    engine.loadSnapshot(snap);

    engine.step({ ...createEmptyInputState(), heavy: true }, createEmptyInputState());
    stepMany(engine, 30);

    snap = engine.getSnapshot();
    expect(snap.phase).toBe('round_over');
    expect(snap.fighters[0].roundsWon).toBe(1);

    // Advance past round_over -> Round 2 intro -> fighting
    stepMany(engine, ROUND_OVER_FRAMES + INTRO_FRAMES + 5);
    snap = engine.getSnapshot();
    expect(snap.roundNumber).toBe(2);
    expect(snap.phase).toBe('fighting');

    // KO Round 2
    snap.fighters[1].x = -1.2;
    snap.fighters[0].x = -2.4;
    snap.fighters[1].health = 50;
    engine.loadSnapshot(snap);

    engine.step({ ...createEmptyInputState(), heavy: true }, createEmptyInputState());
    stepMany(engine, ROUND_OVER_FRAMES + 35);

    snap = engine.getSnapshot();
    expect(snap.phase).toBe('match_over');
    expect(snap.winnerSlot).toBe(1);
    expect(snap.fighters[0].roundsWon).toBe(2);
  });

  it('handles simultaneous Double-KO and Time-Over percentage wins', () => {
    const doubleKoEngine = new CombatEngine('uncle-kopi', 'ah-beng');
    stepMany(doubleKoEngine, INTRO_FRAMES + 1);
    const s = doubleKoEngine.getSnapshot();
    s.fighters[0].health = 0;
    s.fighters[1].health = 0;
    doubleKoEngine.loadSnapshot(s);
    const evs = doubleKoEngine.step(createEmptyInputState(), createEmptyInputState());
    expect(evs.some((e) => e.type === 'double_ko')).toBe(true);
    expect(doubleKoEngine.getSnapshot().winnerSlot).toBe('draw');

    const timeEngine = new CombatEngine('uncle-kopi', 'ah-beng');
    stepMany(timeEngine, INTRO_FRAMES + 1);
    const ts = timeEngine.getSnapshot();
    ts.fighters[1].health = 400;
    ts.roundTimerFrames = 1;
    timeEngine.loadSnapshot(ts);
    const tevs = timeEngine.step(createEmptyInputState(), createEmptyInputState());
    expect(tevs.some((e) => e.type === 'time_over')).toBe(true);
    expect(timeEngine.getSnapshot().winnerSlot).toBe(1);
    expect(ROUND_SECONDS * FPS).toBe(3600);
  });

  it('supports warm-up dummy recovery and forfeit win', () => {
    const warmup = new CombatEngine('uncle-kopi', 'makcik-thunder', { isWarmup: true });
    const ws = warmup.getSnapshot();
    ws.fighters[1].health = 200;
    warmup.loadSnapshot(ws);
    stepMany(warmup, 95);
    expect(warmup.getSnapshot().fighters[1].health).toBe(warmup.getSnapshot().fighters[1].maxHealth);

    const forfeitEngine = new CombatEngine('ah-beng', 'uncle-kopi');
    forfeitEngine.applyForfeit(2);
    const fs = forfeitEngine.getSnapshot();
    expect(fs.phase).toBe('match_over');
    expect(fs.winnerSlot).toBe(2);
    expect(fs.resultType).toBe('forfeit');
  });
});

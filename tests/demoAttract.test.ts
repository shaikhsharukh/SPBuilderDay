import { describe, expect, it } from 'vitest';
import { CombatEngine, INTRO_FRAMES } from '@/game/combatEngine';
import { DEMO_MATCHUPS, computeDemoAiInputs, pickDemoRoast } from '@/game/demoAttract';

describe('Attract Mode Demo Fight Driver', () => {
  it('drives two AI fighters through active combat moves and produces roasts cleanly', () => {
    const [p1, p2] = DEMO_MATCHUPS[0];
    const engine = new CombatEngine(p1, p2);

    let sawSpecialOrHit = false;
    for (let i = 0; i < INTRO_FRAMES + 240; i += 1) {
      const snap = engine.getSnapshot();
      const [in1, in2] = computeDemoAiInputs(snap, i);
      const evs = engine.step(in1, in2);
      if (evs.some((e) => e.type === 'hit' || e.type === 'special' || e.type === 'projectile')) {
        sawSpecialOrHit = true;
      }
    }

    expect(sawSpecialOrHit).toBe(true);
    expect(pickDemoRoast(60, 1).text.length).toBeGreaterThan(5);
    expect(pickDemoRoast(300, 2).text.length).toBeGreaterThan(5);
  });
});

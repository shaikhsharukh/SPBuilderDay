import { describe, expect, it } from 'vitest';
import { FIGHTER_LIST, FIGHTERS } from '@/game/fighters';
import {
  SINGLISH_ROASTS,
  getRoastsByCategory,
  getSignatureRoastsForFighter,
  pickContextualRoast,
} from '@/game/roasts';

describe('Fighter Roster & Movesets', () => {
  it('provides 3 distinct fighters with contrasting stats and distinct mirror palettes', () => {
    expect(FIGHTER_LIST).toHaveLength(3);
    for (const fighter of FIGHTER_LIST) {
      expect(fighter.primaryPalette.primary).not.toBe(fighter.mirrorPalette.primary);
      expect(fighter.moves.filter((m) => m.category === 'basic').length).toBeGreaterThanOrEqual(2);
      expect(fighter.moves.filter((m) => m.category === 'special').length).toBeGreaterThanOrEqual(2);
      expect(fighter.moves.filter((m) => m.category === 'super')).toHaveLength(1);
    }
  });

  it('includes both accessible inputs and quarter-circle motion hints for specials', () => {
    for (const fighter of Object.values(FIGHTERS)) {
      const specials = fighter.moves.filter((m) => m.category === 'special');
      for (const sp of specials) {
        expect(sp.accessibleInput.length).toBeGreaterThan(0);
        expect(sp.motionInput).toBeTruthy();
      }
    }
  });
});

describe('Singlish Roast Catalog', () => {
  it('provides at least 16 unique Singlish roasts covering every match category', () => {
    expect(SINGLISH_ROASTS.length).toBeGreaterThanOrEqual(16);
    const uniqueTexts = new Set(SINGLISH_ROASTS.map((r) => r.text));
    expect(uniqueTexts.size).toBe(SINGLISH_ROASTS.length);

    expect(getRoastsByCategory('opening').length).toBeGreaterThanOrEqual(3);
    expect(getRoastsByCategory('mid_fight').length).toBeGreaterThanOrEqual(4);
    expect(getRoastsByCategory('flex').length).toBeGreaterThanOrEqual(3);
    expect(getRoastsByCategory('ko').length).toBeGreaterThanOrEqual(3);
  });

  it('provides signature roasts for each fighter and picks contextual burns', () => {
    for (const f of FIGHTER_LIST) {
      expect(getSignatureRoastsForFighter(f.id).length).toBeGreaterThanOrEqual(2);
    }
    const comboRoast = pickContextualRoast('hit', 4, 'uncle-kopi');
    expect(comboRoast.category).toBe('mid_fight');

    const blockRoast = pickContextualRoast('block', 1, 'ah-beng');
    expect(blockRoast.category).toBe('flex');

    const koRoast = pickContextualRoast('ko', 3, 'makcik-thunder');
    expect(koRoast.fighterAffinity).toBe('makcik-thunder');
  });
});

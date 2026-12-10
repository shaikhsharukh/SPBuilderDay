import type { CombatEvent, FighterId, RoastCategory, SinglishRoast } from './types';

export const SINGLISH_ROASTS: SinglishRoast[] = [
  // Opening Trash Talk (4)
  {
    id: 'open-1',
    text: 'Confirm plus chop you kena KO!',
    subtext: 'Guaranteed knockout incoming',
    category: 'opening',
    tone: 'hype',
  },
  {
    id: 'open-2',
    text: 'Steady bom pi pi, ready or not?',
    subtext: 'Stay calm... if you can',
    category: 'opening',
    tone: 'chill',
  },
  {
    id: 'open-3',
    text: 'Today very free ah? Come take L!',
    subtext: 'Free delivery of one defeat',
    category: 'opening',
    tone: 'burn',
  },
  {
    id: 'open-4',
    text: 'Bo jio your skill where?!',
    subtext: 'Did you forget to invite your skills?',
    category: 'opening',
    tone: 'burn',
  },

  // Mid-Fight Burns (6)
  {
    id: 'mid-1',
    text: 'Wah lau eh, your block button spoil ah?',
    subtext: 'Did your guard key break?',
    category: 'mid_fight',
    tone: 'burn',
  },
  {
    id: 'mid-2',
    text: 'Siao ah, button mashing only?',
    subtext: 'Zero strategy, pure panic',
    category: 'mid_fight',
    tone: 'burn',
  },
  {
    id: 'mid-3',
    text: 'Blur sotong! Looking where?!',
    subtext: 'Completely clueless right now',
    category: 'mid_fight',
    tone: 'burn',
  },
  {
    id: 'mid-4',
    text: 'Even MRT faster than your startup!',
    subtext: 'Slowest swing on the North-South line',
    category: 'mid_fight',
    tone: 'hype',
  },
  {
    id: 'mid-5',
    text: 'Don’t play play ah, kena whack later!',
    subtext: 'Stop messing around or pay the price',
    category: 'mid_fight',
    tone: 'hype',
  },
  {
    id: 'mid-6',
    text: 'Alamak, fighting or swatting mosquitoes?',
    subtext: 'All those whiffs hitting empty air',
    category: 'mid_fight',
    tone: 'burn',
  },

  // Comeback / Block Flex (4)
  {
    id: 'flex-1',
    text: 'Can or not? Try harder lah bro!',
    subtext: 'Is that really your best shot?',
    category: 'flex',
    tone: 'chill',
  },
  {
    id: 'flex-2',
    text: 'Nice try sia, almost scratch my shirt!',
    subtext: 'Barely felt a breeze',
    category: 'flex',
    tone: 'chill',
  },
  {
    id: 'flex-3',
    text: 'Relak lah, kopi haven’t kick in yet!',
    subtext: 'Just warming up over here',
    category: 'flex',
    tone: 'chill',
  },
  {
    id: 'flex-4',
    text: 'Paiseh ah, read you like 4D!',
    subtext: 'Predicted every single move',
    category: 'flex',
    tone: 'hype',
  },

  // KO / Victory Roasts (4)
  {
    id: 'ko-1',
    text: 'Kena whack until blur sotong!',
    subtext: 'Knocked dizzy into tomorrow',
    category: 'ko',
    tone: 'finisher',
  },
  {
    id: 'ko-2',
    text: 'Go eat chicken rice cool down lah!',
    subtext: 'Take a hawker break after that loss',
    category: 'ko',
    tone: 'finisher',
  },
  {
    id: 'ko-3',
    text: 'Wait you cry father cry mother!',
    subtext: 'Total emotional and arcade defeat',
    category: 'ko',
    tone: 'finisher',
  },
  {
    id: 'ko-4',
    text: 'GGWP, next time bring your ah ma!',
    subtext: 'Even grandma combos faster',
    category: 'ko',
    tone: 'finisher',
  },

  // Signature Fighter Roasts (6)
  {
    id: 'sig-kopi-1',
    text: 'Drink kopi first lah, slow like breakdown!',
    subtext: 'Uncle Kopi signature burn',
    category: 'signature',
    fighterAffinity: 'uncle-kopi',
    tone: 'burn',
  },
  {
    id: 'sig-kopi-2',
    text: 'Kopi-O Gao — one sip you flat!',
    subtext: 'Extra thick espresso knockout',
    category: 'signature',
    fighterAffinity: 'uncle-kopi',
    tone: 'finisher',
  },
  {
    id: 'sig-beng-1',
    text: 'Eh hello, my grab faster than GrabFood!',
    subtext: 'Ah Beng Blitz speed flex',
    category: 'signature',
    fighterAffinity: 'ah-beng',
    tone: 'hype',
  },
  {
    id: 'sig-beng-2',
    text: 'Don’t bluff lah, Yishun style undefeated!',
    subtext: 'Ah Beng Blitz district pride',
    category: 'signature',
    fighterAffinity: 'ah-beng',
    tone: 'finisher',
  },
  {
    id: 'sig-makcik-1',
    text: 'Even my ah ma block better than you!',
    subtext: 'Makcik Thunder guard check',
    category: 'signature',
    fighterAffinity: 'makcik-thunder',
    tone: 'burn',
  },
  {
    id: 'sig-makcik-2',
    text: 'Take extra sambal — confirm cry mother!',
    subtext: 'Makcik Thunder spicy finisher',
    category: 'signature',
    fighterAffinity: 'makcik-thunder',
    tone: 'finisher',
  },
];

export const ROAST_CATEGORY_HOTKEYS: Array<{
  key: string;
  category: RoastCategory;
  label: string;
}> = [
  { key: '1', category: 'opening', label: 'Opening' },
  { key: '2', category: 'mid_fight', label: 'Mid-Fight' },
  { key: '3', category: 'flex', label: 'Flex' },
  { key: '4', category: 'ko', label: 'KO Burn' },
];

export function getRoastsByCategory(category: RoastCategory): SinglishRoast[] {
  return SINGLISH_ROASTS.filter((r) => r.category === category);
}

export function getSignatureRoastsForFighter(fighterId: FighterId): SinglishRoast[] {
  return SINGLISH_ROASTS.filter(
    (r) => r.category === 'signature' && r.fighterAffinity === fighterId,
  );
}

export function pickRandomRoastForSlot(
  category: RoastCategory,
  fighterId?: FighterId,
  seedOffset = 0,
): SinglishRoast {
  const pool =
    category === 'signature' && fighterId
      ? getSignatureRoastsForFighter(fighterId)
      : getRoastsByCategory(category);
  const effectivePool = pool.length > 0 ? pool : SINGLISH_ROASTS;
  const idx = Math.abs(Math.floor(Date.now() / 17) + seedOffset) % effectivePool.length;
  return effectivePool[idx];
}

export function pickContextualRoast(
  eventType: CombatEvent['type'],
  combo: number,
  fighterId: FighterId,
): SinglishRoast {
  if (eventType === 'ko' || eventType === 'super') {
    const sigs = getSignatureRoastsForFighter(fighterId);
    if (sigs.length > 0 && combo >= 3) {
      return sigs[sigs.length - 1];
    }
    return getRoastsByCategory('ko')[combo % getRoastsByCategory('ko').length];
  }
  if (eventType === 'block') {
    const flexes = getRoastsByCategory('flex');
    return flexes[combo % flexes.length];
  }
  if (combo >= 3) {
    const mids = getRoastsByCategory('mid_fight');
    return mids[combo % mids.length];
  }
  const sigs = getSignatureRoastsForFighter(fighterId);
  return sigs[0] ?? SINGLISH_ROASTS[0];
}

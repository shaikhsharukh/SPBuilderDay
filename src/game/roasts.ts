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
    text: 'Steady lah, I go easy—use one hand only!',
    subtext: 'Pure kopitiam confidence',
    category: 'opening',
    tone: 'chill',
  },
  {
    id: 'open-3',
    text: 'Bro sure or not? Later cry don’t jio me!',
    subtext: 'Don’t say I never warn you',
    category: 'opening',
    tone: 'burn',
  },
  {
    id: 'open-4',
    text: 'Eh hello, tutorial finish already leh!',
    subtext: 'Time to wake up and block',
    category: 'opening',
    tone: 'burn',
  },

  // Mid-Fight Burns (6)
  {
    id: 'mid-1',
    text: 'Walao eh! Block button spoil or forgot pay bill?!',
    subtext: 'Zero defense detected',
    category: 'mid_fight',
    tone: 'burn',
  },
  {
    id: 'mid-2',
    text: 'Siao ah! Press buttons like buying Toto!',
    subtext: 'Random mashing won’t save you',
    category: 'mid_fight',
    tone: 'burn',
  },
  {
    id: 'mid-3',
    text: 'Blur sotong! Looking at Merlion for what?!',
    subtext: 'Focus on the fight lah',
    category: 'mid_fight',
    tone: 'burn',
  },
  {
    id: 'mid-4',
    text: 'Abuden?! Stand there wait for GrabFood ah?!',
    subtext: 'Stop spacing out in neutral',
    category: 'mid_fight',
    tone: 'hype',
  },
  {
    id: 'mid-5',
    text: 'Aiyah, mosquito bite harder than that lah!',
    subtext: 'Weak poke, zero damage',
    category: 'mid_fight',
    tone: 'hype',
  },
  {
    id: 'mid-6',
    text: 'Oi! My grandma on trackpad combo faster!',
    subtext: 'Even ah ma has better frame data',
    category: 'mid_fight',
    tone: 'burn',
  },

  // Comeback / Block Flex (4)
  {
    id: 'flex-1',
    text: 'Can or not sia?! Try harder lah macha!',
    subtext: 'Give me a real challenge',
    category: 'flex',
    tone: 'chill',
  },
  {
    id: 'flex-2',
    text: 'Shiok ah, tickle only—need kopi wake up!',
    subtext: 'Barely felt that hit',
    category: 'flex',
    tone: 'chill',
  },
  {
    id: 'flex-3',
    text: 'Relak brudder, haven’t switch on turbo yet!',
    subtext: 'Still warming up',
    category: 'flex',
    tone: 'chill',
  },
  {
    id: 'flex-4',
    text: 'Paiseh ah, read you like 4D winning number!',
    subtext: 'Hard read every move',
    category: 'flex',
    tone: 'hype',
  },

  // KO / Victory Roasts (4)
  {
    id: 'ko-1',
    text: 'Tapaoed! Go eat chicken rice cool down!',
    subtext: 'Packed up and sent home',
    category: 'ko',
    tone: 'finisher',
  },
  {
    id: 'ko-2',
    text: 'Kena whack until blur sotong—next match lah!',
    subtext: 'Knocked dizzy into next week',
    category: 'ko',
    tone: 'finisher',
  },
  {
    id: 'ko-3',
    text: 'Kiasu until forget how to block ah? Swee!',
    subtext: 'Too greedy, got punished',
    category: 'ko',
    tone: 'finisher',
  },
  {
    id: 'ko-4',
    text: 'Confirm cry father cry mother! GGWP!',
    subtext: 'Total arcade destruction',
    category: 'ko',
    tone: 'finisher',
  },

  // Signature Fighter Roasts (6)
  {
    id: 'sig-kopi-1',
    text: 'Eh boy, slow like Circle Line breakdown sia!',
    subtext: 'Uncle Kopi speed check',
    category: 'signature',
    fighterAffinity: 'uncle-kopi',
    tone: 'burn',
  },
  {
    id: 'sig-kopi-2',
    text: 'Kopi-O Gao! Drink finish go sleep lah!',
    subtext: 'Extra thick espresso KO',
    category: 'signature',
    fighterAffinity: 'uncle-kopi',
    tone: 'finisher',
  },
  {
    id: 'sig-beng-1',
    text: 'Chiong ah! My dash faster than ERP gantry!',
    subtext: 'Ah Beng Blitz rushdown flex',
    category: 'signature',
    fighterAffinity: 'ah-beng',
    tone: 'hype',
  },
  {
    id: 'sig-beng-2',
    text: 'Don’t play play with Yishun final boss!',
    subtext: 'Ah Beng Blitz undefeated pride',
    category: 'signature',
    fighterAffinity: 'ah-beng',
    tone: 'finisher',
  },
  {
    id: 'sig-makcik-1',
    text: 'Aiyo, block made of tau huay ah?!',
    subtext: 'Makcik Thunder guard crush',
    category: 'signature',
    fighterAffinity: 'makcik-thunder',
    tone: 'burn',
  },
  {
    id: 'sig-makcik-2',
    text: 'Extra sambal coming—confirm sweat tomorrow!',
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

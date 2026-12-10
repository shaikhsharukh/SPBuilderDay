export type FighterId = 'uncle-kopi' | 'ah-beng' | 'makcik-thunder';

export type MoveCategory = 'basic' | 'block' | 'special' | 'super';

export type MoveSlot = 'light' | 'heavy' | 'special1' | 'special2' | 'super';

export interface CombatMove {
  id: string;
  slot: MoveSlot;
  name: string;
  singlishName: string;
  category: MoveCategory;
  accessibleInput: string;
  motionInput?: string;
  startupFrames: number;
  activeFrames: number;
  recoveryFrames: number;
  damage: number;
  chipDamage: number;
  meterCost: number;
  meterGain: number;
  range: number;
  knockback: number;
  hitstunFrames: number;
  blockstunFrames: number;
  isProjectile?: boolean;
  projectileSpeed?: number;
  isLauncher?: boolean;
  isDash?: boolean;
  dashSpeed?: number;
  armor?: boolean;
  vfxColor: string;
  calloutText: string;
  description: string;
}

export interface FighterPalette {
  primary: string;
  secondary: string;
  accent: string;
  skin: string;
  aura: string;
  hair: string;
}

export interface FighterProfile {
  id: FighterId;
  name: string;
  title: string;
  district: string;
  archetype: string;
  stats: {
    speed: number;
    power: number;
    reach: number;
  };
  walkSpeed: number;
  jumpVelocity: number;
  maxHealth: number;
  primaryPalette: FighterPalette;
  mirrorPalette: FighterPalette;
  moves: CombatMove[];
  signatureRoastIds: string[];
  bio: string;
  voicePitch: number;
  voiceRate: number;
}

export type RoastCategory = 'opening' | 'mid_fight' | 'flex' | 'ko' | 'signature';

export interface SinglishRoast {
  id: string;
  text: string;
  subtext: string;
  category: RoastCategory;
  fighterAffinity?: FighterId;
  tone: 'hype' | 'burn' | 'chill' | 'finisher';
}

export type PlayerSlot = 1 | 2;

export type RoomLifecycleState =
  | 'lobby'
  | 'waiting'
  | 'fighter_select'
  | 'in_match'
  | 'post_match'
  | 'room_full';

export type FighterActionState =
  | 'idle'
  | 'walk'
  | 'jump'
  | 'crouch'
  | 'block'
  | 'startup'
  | 'active'
  | 'recovery'
  | 'hitstun'
  | 'taunt'
  | 'ko'
  | 'victory';

export interface PlayerInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  block: boolean;
  light: boolean;
  heavy: boolean;
  special1: boolean;
  special2: boolean;
  superMove: boolean;
  seq: number;
}

export interface FighterSimState {
  slot: PlayerSlot;
  fighterId: FighterId;
  useMirrorPalette: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  health: number;
  maxHealth: number;
  superMeter: number;
  state: FighterActionState;
  stateFrame: number;
  activeMoveId: string | null;
  moveHitApplied: boolean;
  comboCount: number;
  comboTimerFrames: number;
  roundsWon: number;
  maxComboMatch: number;
  specialsLandedMatch: number;
  roastsFiredMatch: number;
}

export interface ProjectileState {
  id: string;
  ownerSlot: PlayerSlot;
  x: number;
  y: number;
  vx: number;
  damage: number;
  chipDamage: number;
  color: string;
  label: string;
  radius: number;
}

export type RoundPhase = 'intro' | 'fighting' | 'round_over' | 'match_over';

export type RoundResultType = 'ko' | 'double_ko' | 'time_over' | 'forfeit' | null;

export interface CombatEvent {
  id: string;
  tick: number;
  type:
    | 'hit'
    | 'block'
    | 'special'
    | 'super'
    | 'projectile'
    | 'ko'
    | 'double_ko'
    | 'time_over'
    | 'round_start'
    | 'taunt';
  attackerSlot: PlayerSlot;
  defenderSlot?: PlayerSlot;
  x: number;
  y: number;
  damage?: number;
  combo?: number;
  moveName?: string;
  callout?: string;
  color?: string;
}

export interface MatchSnapshot {
  tick: number;
  roundNumber: number;
  phase: RoundPhase;
  phaseTimerFrames: number;
  roundTimerFrames: number;
  hitStopFrames: number;
  winnerSlot: PlayerSlot | 'draw' | null;
  resultType: RoundResultType;
  isWarmup: boolean;
  fighters: [FighterSimState, FighterSimState];
  projectiles: ProjectileState[];
}

export interface RoastEvent {
  id: string;
  senderSlot: PlayerSlot;
  senderHandle: string;
  fighterId: FighterId;
  roastId: string;
  text: string;
  subtext: string;
  category: RoastCategory;
  timestamp: number;
}

export interface RoomParticipant {
  clientId: string;
  handle: string;
  joinedAt: number;
  slot: PlayerSlot | null;
  fighterId: FighterId;
  ready: boolean;
  rematchVote: 'none' | 'rematch' | 'change_fighter';
}

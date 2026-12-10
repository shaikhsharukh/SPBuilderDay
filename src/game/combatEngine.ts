import { FIGHTERS, getMoveById, getMoveBySlot } from './fighters';
import { createEmptyInputState } from './inputBuffer';
import type {
  CombatEvent,
  CombatMove,
  FighterId,
  FighterSimState,
  MatchSnapshot,
  PlayerInputState,
  PlayerSlot,
  ProjectileState,
} from './types';

export const FPS = 60;
export const DT = 1 / FPS;
export const ARENA_HALF_WIDTH = 7.0;
export const FIGHTER_MIN_SEPARATION = 1.05;
export const GRAVITY = -28;
export const ROUND_SECONDS = 60;
export const INTRO_FRAMES = 90; // 1.5s
export const ROUND_OVER_FRAMES = 150; // 2.5s
export const TAUNT_FRAMES = 38;
export const ROUNDS_TO_WIN = 2;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createFighterState(
  slot: PlayerSlot,
  fighterId: FighterId,
  useMirrorPalette: boolean,
  roundsWon = 0,
  maxComboMatch = 0,
  specialsLandedMatch = 0,
  roastsFiredMatch = 0,
): FighterSimState {
  const profile = FIGHTERS[fighterId];
  return {
    slot,
    fighterId,
    useMirrorPalette,
    x: slot === 1 ? -2.6 : 2.6,
    y: 0,
    vx: 0,
    vy: 0,
    facing: slot === 1 ? 1 : -1,
    health: profile.maxHealth,
    maxHealth: profile.maxHealth,
    superMeter: 0,
    state: 'idle',
    stateFrame: 0,
    activeMoveId: null,
    moveHitApplied: false,
    comboCount: 0,
    comboTimerFrames: 0,
    roundsWon,
    maxComboMatch,
    specialsLandedMatch,
    roastsFiredMatch,
  };
}

export class CombatEngine {
  private snapshot: MatchSnapshot;
  private dummyHealTimer = 0;
  private eventSeq = 0;
  private projectileSeq = 0;

  constructor(
    p1Fighter: FighterId,
    p2Fighter: FighterId,
    options?: { isWarmup?: boolean },
  ) {
    const isWarmup = options?.isWarmup ?? false;
    const mirror = p1Fighter === p2Fighter && !isWarmup;
    this.snapshot = {
      tick: 0,
      roundNumber: 1,
      phase: isWarmup ? 'fighting' : 'intro',
      phaseTimerFrames: isWarmup ? 0 : INTRO_FRAMES,
      roundTimerFrames: ROUND_SECONDS * FPS,
      hitStopFrames: 0,
      winnerSlot: null,
      resultType: null,
      isWarmup,
      fighters: [
        createFighterState(1, p1Fighter, false),
        createFighterState(2, p2Fighter, mirror),
      ],
      projectiles: [],
    };
  }

  getSnapshot(): MatchSnapshot {
    return structuredClone(this.snapshot);
  }

  loadSnapshot(snap: MatchSnapshot): void {
    this.snapshot = structuredClone(snap);
  }

  private nextEventId(): string {
    this.eventSeq += 1;
    return `ev-${this.snapshot.tick}-${this.eventSeq}`;
  }

  triggerTaunt(slot: PlayerSlot): CombatEvent | null {
    const f = this.snapshot.fighters[slot - 1];
    f.roastsFiredMatch += 1;

    const canAnimate =
      f.y <= 0.01 &&
      (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'victory');

    if (!canAnimate) return null;

    if (f.state !== 'victory') {
      f.state = 'taunt';
      f.stateFrame = 0;
      f.vx = 0;
    }

    return {
      id: this.nextEventId(),
      tick: this.snapshot.tick,
      type: 'taunt',
      attackerSlot: slot,
      x: f.x,
      y: f.y + 1.8,
    };
  }

  applyForfeit(winnerSlot: PlayerSlot): CombatEvent {
    const loserSlot: PlayerSlot = winnerSlot === 1 ? 2 : 1;
    this.snapshot.phase = 'match_over';
    this.snapshot.winnerSlot = winnerSlot;
    this.snapshot.resultType = 'forfeit';
    this.snapshot.fighters[winnerSlot - 1].state = 'victory';
    this.snapshot.fighters[winnerSlot - 1].roundsWon = ROUNDS_TO_WIN;
    this.snapshot.fighters[loserSlot - 1].state = 'ko';
    this.snapshot.fighters[loserSlot - 1].health = 0;

    return {
      id: this.nextEventId(),
      tick: this.snapshot.tick,
      type: 'ko',
      attackerSlot: winnerSlot,
      defenderSlot: loserSlot,
      x: this.snapshot.fighters[loserSlot - 1].x,
      y: 1.0,
      callout: 'FORFEIT WIN!',
      color: '#facc15',
    };
  }

  private startNextRound(): CombatEvent[] {
    const [f1, f2] = this.snapshot.fighters;
    const mirror = f1.fighterId === f2.fighterId && !this.snapshot.isWarmup;
    const p1SuperCarry = Math.min(100, f1.superMeter);
    const p2SuperCarry = Math.min(100, f2.superMeter);

    this.snapshot.roundNumber += 1;
    this.snapshot.phase = 'intro';
    this.snapshot.phaseTimerFrames = INTRO_FRAMES;
    this.snapshot.roundTimerFrames = ROUND_SECONDS * FPS;
    this.snapshot.hitStopFrames = 0;
    this.snapshot.winnerSlot = null;
    this.snapshot.resultType = null;
    this.snapshot.projectiles = [];

    this.snapshot.fighters = [
      createFighterState(
        1,
        f1.fighterId,
        false,
        f1.roundsWon,
        f1.maxComboMatch,
        f1.specialsLandedMatch,
        f1.roastsFiredMatch,
      ),
      createFighterState(
        2,
        f2.fighterId,
        mirror,
        f2.roundsWon,
        f2.maxComboMatch,
        f2.specialsLandedMatch,
        f2.roastsFiredMatch,
      ),
    ];
    this.snapshot.fighters[0].superMeter = p1SuperCarry;
    this.snapshot.fighters[1].superMeter = p2SuperCarry;

    return [
      {
        id: this.nextEventId(),
        tick: this.snapshot.tick,
        type: 'round_start',
        attackerSlot: 1,
        x: 0,
        y: 1.5,
        callout: `ROUND ${this.snapshot.roundNumber}`,
      },
    ];
  }

  step(p1Input: PlayerInputState, p2Input: PlayerInputState): CombatEvent[] {
    const events: CombatEvent[] = [];
    this.snapshot.tick += 1;

    if (this.snapshot.hitStopFrames > 0) {
      this.snapshot.hitStopFrames -= 1;
      return events;
    }

    const [f1, f2] = this.snapshot.fighters;

    if (this.snapshot.phase === 'intro') {
      this.snapshot.phaseTimerFrames -= 1;
      if (this.snapshot.phaseTimerFrames <= 0) {
        this.snapshot.phase = 'fighting';
        events.push({
          id: this.nextEventId(),
          tick: this.snapshot.tick,
          type: 'round_start',
          attackerSlot: 1,
          x: 0,
          y: 1.5,
          callout: 'FIGHT!',
        });
      }
      return events;
    }

    if (this.snapshot.phase === 'round_over') {
      this.updatePhysicsOnly(f1);
      this.updatePhysicsOnly(f2);
      this.snapshot.phaseTimerFrames -= 1;
      if (this.snapshot.phaseTimerFrames <= 0) {
        if (
          f1.roundsWon >= ROUNDS_TO_WIN ||
          f2.roundsWon >= ROUNDS_TO_WIN
        ) {
          this.snapshot.phase = 'match_over';
          this.snapshot.winnerSlot = f1.roundsWon >= ROUNDS_TO_WIN ? 1 : 2;
        } else {
          events.push(...this.startNextRound());
        }
      }
      return events;
    }

    if (this.snapshot.phase === 'match_over') {
      this.updatePhysicsOnly(f1);
      this.updatePhysicsOnly(f2);
      return events;
    }

    // Active fighting phase
    const empty2 = this.snapshot.isWarmup ? createEmptyInputState(0) : p2Input;

    // Update ground facing before processing input
    this.updateFacing(f1, f2);
    this.updateFacing(f2, f1);

    this.stepFighter(f1, f2, p1Input, events);
    this.stepFighter(f2, f1, empty2, events);

    // Prevent fighter overlap
    this.resolvePushbox(f1, f2);

    // Resolve melee attacks & spawn projectiles
    this.resolveAttackHit(f1, f2, p1Input, empty2, events);
    this.resolveAttackHit(f2, f1, empty2, p1Input, events);

    // Advance & collide projectiles
    this.stepProjectiles(f1, f2, p1Input, empty2, events);

    // Warm-up dummy logic: recover health & boost meter practice
    if (this.snapshot.isWarmup) {
      if (f2.state === 'hitstun' || f2.health <= 0) {
        if (f2.health <= 0) {
          f2.health = f2.maxHealth;
          f2.state = 'idle';
          f2.stateFrame = 0;
        }
        this.dummyHealTimer = 0;
      } else if (f2.health < f2.maxHealth) {
        this.dummyHealTimer += 1;
        if (this.dummyHealTimer >= 90) {
          f2.health = f2.maxHealth;
          f1.comboCount = 0;
          this.dummyHealTimer = 0;
        }
      }
      // Slowly top up P1 super meter in warm-up when idle so player can test Super anytime
      if (f1.superMeter < 100 && f1.state === 'idle') {
        f1.superMeter = Math.min(100, f1.superMeter + 0.12);
      }
      return events;
    }

    // Check KO / Double-KO
    if (f1.health <= 0 || f2.health <= 0) {
      this.resolveKO(events);
      return events;
    }

    // Round countdown timer
    this.snapshot.roundTimerFrames = Math.max(0, this.snapshot.roundTimerFrames - 1);
    if (this.snapshot.roundTimerFrames === 0) {
      this.resolveTimeOver(events);
    }

    return events;
  }

  private updatePhysicsOnly(f: FighterSimState): void {
    f.stateFrame += 1;
    if (f.y > 0 || f.vy > 0) {
      f.vy += GRAVITY * DT;
      f.y += f.vy * DT;
      if (f.y <= 0) {
        f.y = 0;
        f.vy = 0;
      }
    }
    f.x = clamp(f.x + f.vx * DT, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
    f.vx *= 0.85;
  }

  private updateFacing(f: FighterSimState, opponent: FighterSimState): void {
    if (
      f.y <= 0.01 &&
      (f.state === 'idle' || f.state === 'walk' || f.state === 'crouch' || f.state === 'block')
    ) {
      if (Math.abs(opponent.x - f.x) > 0.05) {
        f.facing = opponent.x >= f.x ? 1 : -1;
      }
    }
  }

  private isHoldingBack(f: FighterSimState, input: PlayerInputState): boolean {
    return (f.facing === 1 && input.left && !input.right) || (f.facing === -1 && input.right && !input.left);
  }

  private isGuarding(f: FighterSimState, input: PlayerInputState): boolean {
    if (f.y > 0.05) return false;
    if (f.state === 'startup' || f.state === 'active' || f.state === 'recovery' || f.state === 'hitstun' || f.state === 'ko') {
      return false;
    }
    return input.block || this.isHoldingBack(f, input);
  }

  private stepFighter(
    f: FighterSimState,
    opponent: FighterSimState,
    input: PlayerInputState,
    events: CombatEvent[],
  ): void {
    const profile = FIGHTERS[f.fighterId];
    f.stateFrame += 1;

    // Reset combo count when opponent recovers from hitstun
    if (opponent.state !== 'hitstun') {
      if (f.comboTimerFrames > 0) {
        f.comboTimerFrames -= 1;
      } else {
        f.comboCount = 0;
      }
    } else {
      f.comboTimerFrames = 15;
    }

    // Gravity & vertical integration
    if (f.y > 0 || f.vy > 0) {
      f.vy += GRAVITY * DT;
      f.y += f.vy * DT;
      if (f.y <= 0) {
        f.y = 0;
        f.vy = 0;
        if (f.state === 'jump') {
          f.state = 'idle';
          f.stateFrame = 0;
        }
      }
    }

    // Handle locked states
    if (f.state === 'hitstun') {
      f.x = clamp(f.x + f.vx * DT, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
      f.vx *= 0.86;
      if (f.stateFrame >= (f.comboTimerFrames > 0 ? 18 : 16)) {
        // Released via move's hitstun duration stored in activeMoveId? No, let's track using comboTimerFrames or fixed decay:
      }
      if (f.stateFrame >= Math.max(8, f.comboTimerFrames)) {
        if (f.y <= 0.01) {
          f.state = 'idle';
          f.stateFrame = 0;
        }
      }
      return;
    }

    if (f.state === 'taunt') {
      f.vx = 0;
      // Allow attack cancel out of taunt after 10 frames so players are never trapped!
      const wantsCancel =
        f.stateFrame >= 10 &&
        (input.light || input.heavy || input.special1 || input.special2 || input.superMove || input.block);
      if (!wantsCancel) {
        if (f.stateFrame >= TAUNT_FRAMES) {
          f.state = 'idle';
          f.stateFrame = 0;
        }
        return;
      }
    }

    if (f.state === 'startup' || f.state === 'active' || f.state === 'recovery') {
      const move = getMoveById(f.fighterId, f.activeMoveId);
      if (!move) {
        f.state = 'idle';
        f.stateFrame = 0;
        return;
      }

      if (f.state === 'startup') {
        if (move.isDash && move.dashSpeed && f.stateFrame === Math.max(1, move.startupFrames - 1)) {
          f.vx = f.facing * move.dashSpeed;
        }
        if (f.stateFrame >= move.startupFrames) {
          f.state = 'active';
          f.stateFrame = 0;
          if (move.isLauncher && f.y <= 0.05) {
            f.vy = 7.8;
            f.vx = f.facing * 2.5;
          }
          if (move.isProjectile) {
            this.spawnProjectile(f, move, events);
          }
        }
      } else if (f.state === 'active') {
        if (move.isDash && move.dashSpeed) {
          f.vx = f.facing * move.dashSpeed * 0.85;
        }
        if (f.stateFrame >= move.activeFrames) {
          f.state = 'recovery';
          f.stateFrame = 0;
        }
      } else if (f.state === 'recovery') {
        f.vx *= 0.8;
        if (f.stateFrame >= move.recoveryFrames) {
          f.state = f.y > 0.05 ? 'jump' : 'idle';
          f.stateFrame = 0;
          f.activeMoveId = null;
          f.moveHitApplied = false;
        }
      }

      f.x = clamp(f.x + f.vx * DT, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
      if (!move.isDash) f.vx *= 0.85;
      return;
    }

    // Neutral / Jump / Crouch / Block — allow attack initiation
    if (input.superMove && f.superMeter >= 100 && f.y <= 0.15) {
      this.startMove(f, getMoveBySlot(f.fighterId, 'super'), events);
      return;
    }
    if (input.special1 && f.y <= 0.15) {
      this.startMove(f, getMoveBySlot(f.fighterId, 'special1'), events);
      return;
    }
    if (input.special2 && f.y <= 0.15) {
      this.startMove(f, getMoveBySlot(f.fighterId, 'special2'), events);
      return;
    }
    if (input.heavy) {
      this.startMove(f, getMoveBySlot(f.fighterId, 'heavy'), events);
      return;
    }
    if (input.light) {
      this.startMove(f, getMoveBySlot(f.fighterId, 'light'), events);
      return;
    }

    // Jump initiation
    if (input.up && f.y <= 0.01) {
      f.vy = profile.jumpVelocity;
      const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.vx = moveDir * profile.walkSpeed * 0.9;
      f.state = 'jump';
      f.stateFrame = 0;
      f.x = clamp(f.x + f.vx * DT, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
      return;
    }

    // Airborne movement
    if (f.y > 0.01) {
      f.state = 'jump';
      f.x = clamp(f.x + f.vx * DT, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
      return;
    }

    // Guard / Block
    if (input.block) {
      f.state = 'block';
      f.vx = 0;
      return;
    }

    // Crouch
    if (input.down) {
      f.state = 'crouch';
      f.vx = 0;
      return;
    }

    // Ground Walk
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      f.vx = dir * profile.walkSpeed;
      f.x = clamp(f.x + f.vx * DT, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
      f.state = 'walk';
    } else {
      f.vx = 0;
      f.state = 'idle';
    }
  }

  private startMove(
    f: FighterSimState,
    move: CombatMove,
    events: CombatEvent[],
  ): void {
    f.state = 'startup';
    f.stateFrame = 0;
    f.activeMoveId = move.id;
    f.moveHitApplied = false;
    f.vx = 0;

    if (move.meterCost > 0) {
      f.superMeter = Math.max(0, f.superMeter - move.meterCost);
      this.snapshot.hitStopFrames = Math.max(this.snapshot.hitStopFrames, 6);
    }

    if (move.category === 'special' || move.category === 'super') {
      events.push({
        id: this.nextEventId(),
        tick: this.snapshot.tick,
        type: move.category === 'super' ? 'super' : 'special',
        attackerSlot: f.slot,
        x: f.x,
        y: f.y + 1.4,
        moveName: move.singlishName,
        callout: move.calloutText,
        color: move.vfxColor,
      });
    }
  }

  private spawnProjectile(
    f: FighterSimState,
    move: CombatMove,
    events: CombatEvent[],
  ): void {
    this.projectileSeq += 1;
    const speed = move.projectileSpeed ?? 11;
    const proj: ProjectileState = {
      id: `proj-${this.snapshot.tick}-${this.projectileSeq}`,
      ownerSlot: f.slot,
      x: f.x + f.facing * 1.1,
      y: 1.15,
      vx: f.facing * speed,
      damage: move.damage,
      chipDamage: move.chipDamage,
      color: move.vfxColor,
      label: move.calloutText,
      radius: 0.45,
    };
    this.snapshot.projectiles.push(proj);
    events.push({
      id: this.nextEventId(),
      tick: this.snapshot.tick,
      type: 'projectile',
      attackerSlot: f.slot,
      x: proj.x,
      y: proj.y,
      moveName: move.name,
      callout: move.calloutText,
      color: move.vfxColor,
    });
  }

  private resolvePushbox(f1: FighterSimState, f2: FighterSimState): void {
    if (Math.abs(f1.y - f2.y) > 1.35) return;
    const dist = f2.x - f1.x;
    const absDist = Math.abs(dist);
    if (absDist < FIGHTER_MIN_SEPARATION) {
      const push = (FIGHTER_MIN_SEPARATION - absDist) * 0.5;
      const sign = dist >= 0 ? 1 : -1;
      f1.x = clamp(f1.x - sign * push, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
      f2.x = clamp(f2.x + sign * push, -ARENA_HALF_WIDTH, ARENA_HALF_WIDTH);
    }
  }

  private resolveAttackHit(
    attacker: FighterSimState,
    defender: FighterSimState,
    _attackerInput: PlayerInputState,
    defenderInput: PlayerInputState,
    events: CombatEvent[],
  ): void {
    if (attacker.state !== 'active' || attacker.moveHitApplied) return;
    const move = getMoveById(attacker.fighterId, attacker.activeMoveId);
    if (!move || move.isProjectile) return;

    const dx = (defender.x - attacker.x) * attacker.facing;
    const dy = Math.abs(defender.y - attacker.y);

    // Check forward attack cone & vertical reach
    const verticalReach = move.isLauncher ? 2.1 : 1.55;
    if (dx < -0.35 || dx > move.range || dy > verticalReach) return;

    attacker.moveHitApplied = true;
    this.applyImpact(attacker, defender, move, defenderInput, events);
  }

  private stepProjectiles(
    f1: FighterSimState,
    f2: FighterSimState,
    p1Input: PlayerInputState,
    p2Input: PlayerInputState,
    events: CombatEvent[],
  ): void {
    const projs = this.snapshot.projectiles;
    if (projs.length === 0) return;

    // Move projectiles
    for (const p of projs) {
      p.x += p.vx * DT;
    }

    // Projectile-vs-projectile clash
    const removed = new Set<string>();
    for (let i = 0; i < projs.length; i += 1) {
      for (let j = i + 1; j < projs.length; j += 1) {
        const a = projs[i];
        const b = projs[j];
        if (a.ownerSlot !== b.ownerSlot && Math.abs(a.x - b.x) < a.radius + b.radius) {
          removed.add(a.id);
          removed.add(b.id);
          events.push({
            id: this.nextEventId(),
            tick: this.snapshot.tick,
            type: 'block',
            attackerSlot: a.ownerSlot,
            defenderSlot: b.ownerSlot,
            x: (a.x + b.x) * 0.5,
            y: a.y,
            callout: 'CLASH!',
            color: '#facc15',
          });
        }
      }
    }

    // Projectile-vs-fighter collision
    for (const p of projs) {
      if (removed.has(p.id)) continue;
      if (Math.abs(p.x) > ARENA_HALF_WIDTH + 1.5) {
        removed.add(p.id);
        continue;
      }

      const attacker = p.ownerSlot === 1 ? f1 : f2;
      const defender = p.ownerSlot === 1 ? f2 : f1;
      const defenderInput = p.ownerSlot === 1 ? p2Input : p1Input;

      if (Math.abs(p.x - defender.x) < 0.75 && defender.y < 1.35) {
        removed.add(p.id);
        const pseudoMove: CombatMove = {
          id: 'proj-hit',
          slot: 'special1',
          name: p.label,
          singlishName: p.label,
          category: 'special',
          accessibleInput: 'U',
          startupFrames: 0,
          activeFrames: 1,
          recoveryFrames: 0,
          damage: p.damage,
          chipDamage: p.chipDamage,
          meterCost: 0,
          meterGain: 14,
          range: 1,
          knockback: 3.4,
          hitstunFrames: 18,
          blockstunFrames: 12,
          vfxColor: p.color,
          calloutText: p.label,
          description: '',
        };
        this.applyImpact(attacker, defender, pseudoMove, defenderInput, events);
      }
    }

    this.snapshot.projectiles = projs.filter((p) => !removed.has(p.id));
  }

  private applyImpact(
    attacker: FighterSimState,
    defender: FighterSimState,
    move: CombatMove,
    defenderInput: PlayerInputState,
    events: CombatEvent[],
  ): void {
    const blocked = this.isGuarding(defender, defenderInput);
    const meterMultiplier = this.snapshot.isWarmup ? 1.8 : 1;

    if (blocked) {
      defender.health = Math.max(0, defender.health - move.chipDamage);
      defender.vx = attacker.facing * move.knockback * 0.65;
      defender.state = 'block';
      defender.stateFrame = 0;

      if (move.category !== 'super') {
        attacker.superMeter = Math.min(100, attacker.superMeter + Math.round(move.meterGain * 0.45 * meterMultiplier));
      }
      defender.superMeter = Math.min(100, defender.superMeter + Math.round(6 * meterMultiplier));
      this.snapshot.hitStopFrames = Math.max(this.snapshot.hitStopFrames, 3);

      events.push({
        id: this.nextEventId(),
        tick: this.snapshot.tick,
        type: 'block',
        attackerSlot: attacker.slot,
        defenderSlot: defender.slot,
        x: (attacker.x + defender.x) * 0.5,
        y: defender.y + 1.25,
        damage: move.chipDamage,
        moveName: move.singlishName,
        callout: 'BLOCKED!',
        color: '#38bdf8',
      });
      return;
    }

    // Check armor on defender's active special/super
    const defMove = getMoveById(defender.fighterId, defender.activeMoveId);
    const defenderHasArmor =
      defMove?.armor && (defender.state === 'startup' || defender.state === 'active');

    defender.health = Math.max(0, defender.health - move.damage);

    const wasInHitstun = defender.state === 'hitstun';
    attacker.comboCount = wasInHitstun ? attacker.comboCount + 1 : 1;
    attacker.comboTimerFrames = Math.max(move.hitstunFrames + 8, 22);
    if (attacker.comboCount > attacker.maxComboMatch) {
      attacker.maxComboMatch = attacker.comboCount;
    }

    if (move.category === 'special' || move.category === 'super') {
      attacker.specialsLandedMatch += 1;
    }

    if (move.category !== 'super') {
      attacker.superMeter = Math.min(100, attacker.superMeter + Math.round(move.meterGain * meterMultiplier));
    }
    defender.superMeter = Math.min(100, defender.superMeter + Math.round(8 * meterMultiplier));

    if (!defenderHasArmor) {
      defender.state = 'hitstun';
      defender.stateFrame = 0;
      defender.activeMoveId = null;
      defender.moveHitApplied = false;
      defender.comboTimerFrames = move.hitstunFrames;
      defender.vx = attacker.facing * move.knockback;
      if (move.isLauncher) {
        defender.vy = 6.8;
      }
    }

    this.snapshot.hitStopFrames = Math.max(
      this.snapshot.hitStopFrames,
      move.category === 'super' ? 9 : move.category === 'special' ? 6 : move.slot === 'heavy' ? 5 : 3,
    );

    events.push({
      id: this.nextEventId(),
      tick: this.snapshot.tick,
      type: 'hit',
      attackerSlot: attacker.slot,
      defenderSlot: defender.slot,
      x: (attacker.x + defender.x) * 0.5,
      y: defender.y + 1.25,
      damage: move.damage,
      combo: attacker.comboCount,
      moveName: move.singlishName,
      callout: attacker.comboCount >= 3 ? `${attacker.comboCount} HITS CHIO!` : move.calloutText,
      color: move.vfxColor,
    });
  }

  private resolveKO(events: CombatEvent[]): void {
    const [f1, f2] = this.snapshot.fighters;
    this.snapshot.phase = 'round_over';
    this.snapshot.phaseTimerFrames = ROUND_OVER_FRAMES;
    this.snapshot.hitStopFrames = 14;

    if (f1.health <= 0 && f2.health <= 0) {
      f1.state = 'ko';
      f2.state = 'ko';
      this.snapshot.winnerSlot = 'draw';
      this.snapshot.resultType = 'double_ko';
      events.push({
        id: this.nextEventId(),
        tick: this.snapshot.tick,
        type: 'double_ko',
        attackerSlot: 1,
        defenderSlot: 2,
        x: 0,
        y: 1.5,
        callout: 'DOUBLE KO!',
        color: '#facc15',
      });
      return;
    }

    const winner = f1.health > 0 ? f1 : f2;
    const loser = f1.health > 0 ? f2 : f1;
    winner.roundsWon += 1;
    winner.state = 'victory';
    loser.state = 'ko';
    this.snapshot.winnerSlot = winner.slot;
    this.snapshot.resultType = 'ko';

    events.push({
      id: this.nextEventId(),
      tick: this.snapshot.tick,
      type: 'ko',
      attackerSlot: winner.slot,
      defenderSlot: loser.slot,
      x: loser.x,
      y: 1.3,
      callout: 'K.O.!',
      color: '#ef4444',
    });
  }

  private resolveTimeOver(events: CombatEvent[]): void {
    const [f1, f2] = this.snapshot.fighters;
    const p1Pct = f1.health / f1.maxHealth;
    const p2Pct = f2.health / f2.maxHealth;

    this.snapshot.phase = 'round_over';
    this.snapshot.phaseTimerFrames = ROUND_OVER_FRAMES;
    this.snapshot.resultType = 'time_over';

    if (Math.abs(p1Pct - p2Pct) < 0.0001) {
      this.snapshot.winnerSlot = 'draw';
      events.push({
        id: this.nextEventId(),
        tick: this.snapshot.tick,
        type: 'time_over',
        attackerSlot: 1,
        x: 0,
        y: 1.5,
        callout: 'TIME OVER — DRAW!',
      });
      return;
    }

    const winner = p1Pct > p2Pct ? f1 : f2;
    const loser = p1Pct > p2Pct ? f2 : f1;
    winner.roundsWon += 1;
    winner.state = 'victory';
    loser.state = 'idle';
    this.snapshot.winnerSlot = winner.slot;

    events.push({
      id: this.nextEventId(),
      tick: this.snapshot.tick,
      type: 'time_over',
      attackerSlot: winner.slot,
      defenderSlot: loser.slot,
      x: winner.x,
      y: 1.5,
      callout: 'TIME OVER!',
    });
  }
}

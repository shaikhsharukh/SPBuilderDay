import type { PlayerInputState } from './types';

export type DirectionCode = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface InputSnapshotResult {
  input: PlayerInputState;
  detectedMotion: 'qcf' | 'qcb' | null;
}

const HISTORY_LENGTH = 20;

export function createEmptyInputState(seq = 0): PlayerInputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    block: false,
    light: false,
    heavy: false,
    special1: false,
    special2: false,
    superMove: false,
    seq,
  };
}

/**
 * Tracks held keys, edge-triggered attack presses, and a facing-aware
 * directional history buffer for Street Fighter quarter-circle motions.
 */
export class InputBuffer {
  private heldKeys = new Set<string>();
  private prevAttacks = {
    light: false,
    heavy: false,
    special1: false,
    special2: false,
    superMove: false,
  };
  private dirHistory: DirectionCode[] = [];
  private seq = 0;

  handleKeyDown(code: string): boolean {
    if (this.heldKeys.has(code)) return false;
    this.heldKeys.add(code);
    return true;
  }

  handleKeyUp(code: string): boolean {
    return this.heldKeys.delete(code);
  }

  clearAllInputs(): void {
    this.heldKeys.clear();
    this.prevAttacks = {
      light: false,
      heavy: false,
      special1: false,
      special2: false,
      superMove: false,
    };
    this.dirHistory = [];
  }

  isKeyHeld(code: string): boolean {
    return this.heldKeys.has(code);
  }

  private getRawAxes(): { left: boolean; right: boolean; up: boolean; down: boolean } {
    const left = this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft');
    const right = this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight');
    const up = this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp');
    const down = this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown');
    return { left, right, up, down };
  }

  /**
   * Computes facing-relative numpad direction (6 = forward, 4 = back, 2 = down).
   */
  static toRelativeDirection(
    axes: { left: boolean; right: boolean; up: boolean; down: boolean },
    facing: 1 | -1,
  ): DirectionCode {
    const horiz = (axes.right ? 1 : 0) - (axes.left ? 1 : 0);
    const forward = horiz * facing; // +1 forward, -1 back, 0 neutral
    const vert = (axes.up ? 1 : 0) - (axes.down ? 1 : 0); // +1 up, -1 down

    if (vert < 0) {
      if (forward > 0) return 3;
      if (forward < 0) return 1;
      return 2;
    }
    if (vert > 0) {
      if (forward > 0) return 9;
      if (forward < 0) return 7;
      return 8;
    }
    if (forward > 0) return 6;
    if (forward < 0) return 4;
    return 5;
  }

  /**
   * Checks whether the recent history contains a subsequence (e.g. [2, 3, 6]).
   */
  static matchesSequence(history: DirectionCode[], target: DirectionCode[]): boolean {
    let idx = 0;
    for (const dir of history) {
      if (dir === target[idx]) {
        idx += 1;
        if (idx === target.length) return true;
      }
    }
    return false;
  }

  /**
   * Produces a frame snapshot. Edge-triggers attack buttons and augments
   * Light/Heavy presses with Quarter-Circle Forward/Back motion detection.
   */
  sampleFrame(facing: 1 | -1): InputSnapshotResult {
    const axes = this.getRawAxes();
    const relDir = InputBuffer.toRelativeDirection(axes, facing);
    this.dirHistory.push(relDir);
    if (this.dirHistory.length > HISTORY_LENGTH) {
      this.dirHistory.shift();
    }

    const blockHeld = this.heldKeys.has('KeyK') || this.heldKeys.has('Space');
    const lightHeld = this.heldKeys.has('KeyJ') || this.heldKeys.has('KeyZ');
    const heavyHeld = this.heldKeys.has('KeyL') || this.heldKeys.has('KeyX');
    const sp1Held = this.heldKeys.has('KeyU') || this.heldKeys.has('KeyC');
    const sp2Held = this.heldKeys.has('KeyI') || this.heldKeys.has('KeyV');
    const superHeld = this.heldKeys.has('KeyO') || this.heldKeys.has('KeyB');

    const lightEdge = lightHeld && !this.prevAttacks.light;
    const heavyEdge = heavyHeld && !this.prevAttacks.heavy;
    const sp1Edge = sp1Held && !this.prevAttacks.special1;
    const sp2Edge = sp2Held && !this.prevAttacks.special2;
    const superEdge = superHeld && !this.prevAttacks.superMove;

    this.prevAttacks = {
      light: lightHeld,
      heavy: heavyHeld,
      special1: sp1Held,
      special2: sp2Held,
      superMove: superHeld,
    };

    let detectedMotion: 'qcf' | 'qcb' | null = null;
    let special1 = sp1Edge;
    let special2 = sp2Edge;

    if (lightEdge || heavyEdge) {
      if (InputBuffer.matchesSequence(this.dirHistory, [2, 3, 6])) {
        detectedMotion = 'qcf';
        special1 = true;
        this.dirHistory = [];
      } else if (InputBuffer.matchesSequence(this.dirHistory, [2, 1, 4])) {
        detectedMotion = 'qcb';
        special2 = true;
        this.dirHistory = [];
      }
    }

    this.seq += 1;

    return {
      detectedMotion,
      input: {
        left: axes.left,
        right: axes.right,
        up: axes.up,
        down: axes.down,
        block: blockHeld,
        light: lightEdge && !detectedMotion,
        heavy: heavyEdge && !detectedMotion,
        special1,
        special2,
        superMove: superEdge,
        seq: this.seq,
      },
    };
  }
}

import type { CombatEvent, FighterId } from '@/game/types';

class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(value: boolean): void {
    this.muted = value;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  unlock(): void {
    void this.ensureContext();
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    gainVal = 0.16,
    delaySec = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + durationSec);

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec);
  }

  playHit(heavy = false): void {
    this.tone(heavy ? 180 : 280, heavy ? 42 : 75, heavy ? 0.19 : 0.11, 'sawtooth', heavy ? 0.24 : 0.16);
    this.tone(heavy ? 520 : 720, 120, 0.07, 'square', 0.08);
  }

  playBlock(): void {
    this.tone(860, 420, 0.1, 'triangle', 0.15);
    this.tone(1240, 620, 0.08, 'sine', 0.09);
  }

  playSpecial(): void {
    this.tone(240, 880, 0.22, 'sawtooth', 0.15);
    this.tone(480, 1120, 0.18, 'triangle', 0.1);
  }

  playSuper(): void {
    this.tone(220, 1480, 0.38, 'sawtooth', 0.2);
    this.tone(440, 1760, 0.35, 'square', 0.12);
  }

  playKO(): void {
    this.tone(160, 28, 0.65, 'sawtooth', 0.28);
    this.tone(360, 55, 0.45, 'square', 0.16);
  }

  playRoundBell(): void {
    this.tone(880, 880, 0.18, 'sine', 0.16);
    this.tone(1174, 1174, 0.26, 'sine', 0.18, 0.11);
  }

  /**
   * Expressive arcade soundboard stings (zero robotic TTS!) tuned per fighter personality.
   */
  playRoastCue(fighterId: FighterId): void {
    if (fighterId === 'ah-beng') {
      // Cheeky fast arcade airhorn / rave chirp
      this.tone(587, 784, 0.08, 'sawtooth', 0.12, 0);
      this.tone(784, 1174, 0.12, 'triangle', 0.14, 0.07);
    } else if (fighterId === 'makcik-thunder') {
      // Heavy dramatic brass-like slap sting
      this.tone(260, 390, 0.09, 'sawtooth', 0.15, 0);
      this.tone(390, 520, 0.14, 'square', 0.12, 0.08);
    } else {
      // Classic Neo-Geo hype chime
      this.tone(440, 659, 0.08, 'triangle', 0.14, 0);
      this.tone(659, 988, 0.13, 'triangle', 0.14, 0.07);
    }
  }

  playCombatEvent(ev: CombatEvent): void {
    if (this.muted) return;
    switch (ev.type) {
      case 'hit':
        this.playHit((ev.damage ?? 0) >= 100);
        break;
      case 'block':
        this.playBlock();
        break;
      case 'special':
      case 'projectile':
        this.playSpecial();
        break;
      case 'super':
        this.playSuper();
        break;
      case 'ko':
      case 'double_ko':
        this.playKO();
        break;
      case 'round_start':
        this.playRoundBell();
        break;
      default:
        break;
    }
  }

  speakSinglish(_text: string, fighterId: FighterId): void {
    this.playRoastCue(fighterId);
  }
}

export const arcadeAudio = new ArcadeAudioEngine();

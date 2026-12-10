import type { CombatEvent, FighterId } from '@/game/types';

class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private audioCache = new Map<string, HTMLAudioElement>();
  private currentVoice: HTMLAudioElement | null = null;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(value: boolean): void {
    this.muted = value;
    if (value && this.currentVoice) {
      this.currentVoice.pause();
      this.currentVoice.currentTime = 0;
    }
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

  private playClip(clipPath: string, volume = 0.95): void {
    if (this.muted || typeof window === 'undefined') return;
    try {
      let audio = this.audioCache.get(clipPath);
      if (!audio) {
        audio = new Audio(clipPath);
        audio.preload = 'auto';
        this.audioCache.set(clipPath, audio);
      }
      if (this.currentVoice && this.currentVoice !== audio) {
        this.currentVoice.pause();
        this.currentVoice.currentTime = 0;
      }
      audio.currentTime = 0;
      audio.volume = volume;
      this.currentVoice = audio;
      void audio.play().catch(() => {});
    } catch {
      // Ignore browser autoplay blocks before user gesture
    }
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
    this.playClip('/audio/roasts/announcer-ko.mp3', 1.0);
  }

  playRoundBell(roundNumber = 1, isFightCall = false): void {
    this.tone(880, 880, 0.16, 'sine', 0.14);
    this.tone(1174, 1174, 0.22, 'sine', 0.15, 0.1);
    if (isFightCall) {
      this.playClip('/audio/roasts/announcer-fight.mp3', 0.95);
    } else {
      const r = Math.min(3, Math.max(1, roundNumber));
      this.playClip(`/audio/roasts/announcer-round${r}.mp3`, 0.95);
    }
  }

  playRoastCue(fighterId: FighterId, roastId?: string): void {
    if (fighterId === 'ah-beng') {
      this.tone(587, 880, 0.07, 'triangle', 0.09, 0);
    } else if (fighterId === 'makcik-thunder') {
      this.tone(320, 520, 0.08, 'triangle', 0.1, 0);
    } else {
      this.tone(440, 659, 0.07, 'triangle', 0.09, 0);
    }
    if (roastId) {
      this.playClip(`/audio/roasts/${roastId}.mp3`, 1.0);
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
        this.playKO();
        break;
      case 'double_ko':
        this.tone(160, 28, 0.65, 'sawtooth', 0.28);
        this.playClip('/audio/roasts/announcer-doubleko.mp3', 1.0);
        break;
      case 'time_over':
        this.playClip('/audio/roasts/announcer-timeover.mp3', 1.0);
        break;
      case 'round_start':
        if (ev.callout === 'FIGHT!') {
          this.playRoundBell(1, true);
        } else {
          const match = ev.callout?.match(/\d+/);
          this.playRoundBell(match ? Number(match[0]) : 1, false);
        }
        break;
      default:
        break;
    }
  }

  speakSinglish(_text: string, fighterId: FighterId, roastId?: string): void {
    this.playRoastCue(fighterId, roastId);
  }
}

export const arcadeAudio = new ArcadeAudioEngine();

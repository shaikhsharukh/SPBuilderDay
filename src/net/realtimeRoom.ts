import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type {
  CombatEvent,
  FighterId,
  MatchSnapshot,
  PlayerInputState,
  PlayerSlot,
  RoastEvent,
  RoomParticipant,
} from '@/game/types';
import { getSupabaseClient } from './supabaseClient';

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROAST_COOLDOWN_MS = 2000;
export const DISCONNECT_GRACE_SECONDS = 15;

export function generateRoomCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return code;
}

export function normalizeRoomCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export interface RawPresenceRecord {
  clientId: string;
  handle: string;
  joinedAt: number;
  fighterId: FighterId;
  ready: boolean;
  rematchVote: 'none' | 'rematch' | 'change_fighter';
  status?: 'searching' | 'matched';
}

/**
 * Deterministically ranks room participants by (joinedAt, clientId) and assigns
 * strictly slots 1 and 2. Any client at index >= 2 gets slot = null (Room Full).
 */
export function rankRoomParticipants(
  presenceMap: Record<string, RawPresenceRecord[]>,
): { participants: RoomParticipant[]; overflowClientIds: string[] } {
  const dedup = new Map<string, RawPresenceRecord>();

  for (const entries of Object.values(presenceMap)) {
    for (const entry of entries) {
      if (!entry?.clientId) continue;
      const existing = dedup.get(entry.clientId);
      if (!existing || entry.joinedAt < existing.joinedAt) {
        dedup.set(entry.clientId, entry);
      }
    }
  }

  const sorted = Array.from(dedup.values()).sort((a, b) => {
    if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
    return a.clientId.localeCompare(b.clientId);
  });

  const participants: RoomParticipant[] = [];
  const overflowClientIds: string[] = [];

  sorted.forEach((item, index) => {
    if (index < 2) {
      participants.push({
        clientId: item.clientId,
        handle: item.handle,
        joinedAt: item.joinedAt,
        slot: (index + 1) as PlayerSlot,
        fighterId: item.fighterId,
        ready: item.ready,
        rematchVote: item.rematchVote ?? 'none',
      });
    } else {
      overflowClientIds.push(item.clientId);
    }
  });

  return { participants, overflowClientIds };
}

export function findQuickMatchPair(
  presenceMap: Record<string, RawPresenceRecord[]>,
  myClientId: string,
): { isInitiator: boolean; partnerId: string } | null {
  const dedup = new Map<string, RawPresenceRecord>();
  for (const entries of Object.values(presenceMap)) {
    for (const entry of entries) {
      if (entry?.status !== 'searching') continue;
      const existing = dedup.get(entry.clientId);
      if (!existing || entry.joinedAt < existing.joinedAt) {
        dedup.set(entry.clientId, entry);
      }
    }
  }
  const sorted = Array.from(dedup.values()).sort((a, b) => {
    if (a.joinedAt !== b.joinedAt) return a.joinedAt - b.joinedAt;
    return a.clientId.localeCompare(b.clientId);
  });
  const myIdx = sorted.findIndex((p) => p.clientId === myClientId);
  if (myIdx === -1) return null;
  if (myIdx % 2 === 0 && myIdx + 1 < sorted.length) {
    return { isInitiator: true, partnerId: sorted[myIdx + 1].clientId };
  }
  return null;
}

export interface RoomCallbacks {
  onParticipantsChanged: (participants: RoomParticipant[], mySlot: PlayerSlot | null) => void;
  onRoomFull: () => void;
  onMatchState: (snapshot: MatchSnapshot) => void;
  onCombatEvents: (events: CombatEvent[]) => void;
  onRemoteInput: (input: PlayerInputState) => void;
  onRoast: (roast: RoastEvent) => void;
  onStartMatch: (p1Fighter: FighterId, p2Fighter: FighterId) => void;
  onReturnToFighterSelect: () => void;
  onGraceCountdown: (secondsLeft: number | null) => void;
  onForfeitTimeout: (winnerSlot: PlayerSlot) => void;
  onError: (msg: string) => void;
}

export class RealtimeRoomClient {
  private channel: RealtimeChannel | null = null;
  private supabase: SupabaseClient;
  private myPresence: RawPresenceRecord;
  private mySlot: PlayerSlot | null = null;
  private matchActive = false;
  private graceTimer: ReturnType<typeof setInterval> | null = null;
  private graceSecondsLeft: number | null = null;
  private hadTwoPlayersInMatch = false;
  private roastCooldownUntil = 0;
  private rejectedAsFull = false;
  private connectSettler: (() => void) | null = null;

  constructor(
    public readonly roomCode: string,
    public readonly clientId: string,
    handle: string,
    private callbacks: RoomCallbacks,
    supabaseClient?: SupabaseClient,
  ) {
    this.supabase = supabaseClient ?? getSupabaseClient();
    this.myPresence = {
      clientId,
      handle,
      joinedAt: Date.now(),
      fighterId: 'uncle-kopi',
      ready: false,
      rematchVote: 'none',
    };
  }

  getMySlot(): PlayerSlot | null {
    return this.mySlot;
  }

  wasRejectedAsFull(): boolean {
    return this.rejectedAsFull;
  }

  getRoastCooldownRemainingMs(): number {
    return Math.max(0, this.roastCooldownUntil - Date.now());
  }

  setMatchActive(active: boolean): void {
    this.matchActive = active;
    if (!active) {
      this.hadTwoPlayersInMatch = false;
      this.clearGraceTimer();
    }
  }

  async connect(): Promise<void> {
    const channelName = `arena-room:${normalizeRoomCode(this.roomCode)}`;
    const channel = this.supabase.channel(channelName, {
      config: {
        presence: { key: this.clientId },
        broadcast: { self: false, ack: false },
      },
    });
    this.channel = channel;

    channel
      .on('presence', { event: 'sync' }, () => {
        this.handlePresenceSync();
      })
      .on('broadcast', { event: 'match_state' }, ({ payload }) => {
        if (payload?.snapshot) {
          this.callbacks.onMatchState(payload.snapshot as MatchSnapshot);
        }
      })
      .on('broadcast', { event: 'combat_events' }, ({ payload }) => {
        if (Array.isArray(payload?.events)) {
          this.callbacks.onCombatEvents(payload.events as CombatEvent[]);
        }
      })
      .on('broadcast', { event: 'p2_input' }, ({ payload }) => {
        if (payload?.input) {
          this.callbacks.onRemoteInput(payload.input as PlayerInputState);
        }
      })
      .on('broadcast', { event: 'roast_event' }, ({ payload }) => {
        if (payload?.roast) {
          this.callbacks.onRoast(payload.roast as RoastEvent);
        }
      })
      .on('broadcast', { event: 'start_match' }, ({ payload }) => {
        if (payload?.p1Fighter && payload?.p2Fighter) {
          this.callbacks.onStartMatch(
            payload.p1Fighter as FighterId,
            payload.p2Fighter as FighterId,
          );
        }
      })
      .on('broadcast', { event: 'change_fighter' }, () => {
        this.callbacks.onReturnToFighterSelect();
      });

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const timeout = setTimeout(() => {
        if (settled) return;
        settled = true;
        this.connectSettler = null;
        reject(new Error('Timed out connecting to room channel'));
      }, 10000);

      const finishResolve = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        this.connectSettler = null;
        resolve();
      };

      const finishReject = (err: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        this.connectSettler = null;
        reject(err);
      };

      this.connectSettler = finishResolve;

      channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          try {
            await channel.track(this.myPresence);
            finishResolve();
          } catch (err) {
            if (this.rejectedAsFull) finishResolve();
            else finishReject(err);
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (this.rejectedAsFull) {
            finishResolve();
            return;
          }
          const errMsg = `Realtime connection error (${status})`;
          this.callbacks.onError(errMsg);
          finishReject(new Error(errMsg));
        }
      });
    });
  }

  private handlePresenceSync(): void {
    if (!this.channel) return;
    const raw = this.channel.presenceState<RawPresenceRecord>();
    const { participants, overflowClientIds } = rankRoomParticipants(raw);

    if (overflowClientIds.includes(this.clientId)) {
      this.rejectedAsFull = true;
      this.connectSettler?.();
      void this.disconnect();
      this.callbacks.onRoomFull();
      return;
    }

    const me = participants.find((p) => p.clientId === this.clientId);
    this.mySlot = me?.slot ?? null;
    this.callbacks.onParticipantsChanged(participants, this.mySlot);

    if (this.matchActive) {
      if (participants.length === 2) {
        this.hadTwoPlayersInMatch = true;
        if (this.graceSecondsLeft !== null) {
          this.clearGraceTimer();
        }
      } else if (participants.length === 1 && this.hadTwoPlayersInMatch && this.mySlot) {
        this.startGraceTimer(this.mySlot);
      }
    }
  }

  private startGraceTimer(remainingSlot: PlayerSlot): void {
    if (this.graceTimer) return;
    this.graceSecondsLeft = DISCONNECT_GRACE_SECONDS;
    this.callbacks.onGraceCountdown(this.graceSecondsLeft);

    this.graceTimer = setInterval(() => {
      if (this.graceSecondsLeft === null) return;
      this.graceSecondsLeft -= 1;
      if (this.graceSecondsLeft <= 0) {
        this.clearGraceTimer();
        this.callbacks.onForfeitTimeout(remainingSlot);
      } else {
        this.callbacks.onGraceCountdown(this.graceSecondsLeft);
      }
    }, 1000);
  }

  private clearGraceTimer(): void {
    if (this.graceTimer) {
      clearInterval(this.graceTimer);
      this.graceTimer = null;
    }
    if (this.graceSecondsLeft !== null) {
      this.graceSecondsLeft = null;
      this.callbacks.onGraceCountdown(null);
    }
  }

  async updateFighterSelection(fighterId: FighterId, ready: boolean): Promise<void> {
    this.myPresence = { ...this.myPresence, fighterId, ready };
    await this.channel?.track(this.myPresence);
  }

  async updateRematchVote(vote: 'none' | 'rematch' | 'change_fighter'): Promise<void> {
    this.myPresence = { ...this.myPresence, rematchVote: vote };
    await this.channel?.track(this.myPresence);
  }

  async sendMatchStart(p1Fighter: FighterId, p2Fighter: FighterId): Promise<void> {
    await this.channel?.send({
      type: 'broadcast',
      event: 'start_match',
      payload: { p1Fighter, p2Fighter },
    });
  }

  async sendReturnToFighterSelect(): Promise<void> {
    await this.channel?.send({
      type: 'broadcast',
      event: 'change_fighter',
      payload: { at: Date.now() },
    });
  }

  async sendMatchState(snapshot: MatchSnapshot): Promise<void> {
    await this.channel?.send({
      type: 'broadcast',
      event: 'match_state',
      payload: { snapshot },
    });
  }

  async sendCombatEvents(events: CombatEvent[]): Promise<void> {
    if (events.length === 0) return;
    await this.channel?.send({
      type: 'broadcast',
      event: 'combat_events',
      payload: { events },
    });
  }

  async sendP2Input(input: PlayerInputState): Promise<void> {
    await this.channel?.send({
      type: 'broadcast',
      event: 'p2_input',
      payload: { input },
    });
  }

  async sendRoast(roast: RoastEvent): Promise<boolean> {
    const now = Date.now();
    if (now < this.roastCooldownUntil) return false;
    this.roastCooldownUntil = now + ROAST_COOLDOWN_MS;
    this.callbacks.onRoast(roast);
    await this.channel?.send({
      type: 'broadcast',
      event: 'roast_event',
      payload: { roast },
    });
    return true;
  }

  async disconnect(): Promise<void> {
    this.clearGraceTimer();
    if (this.channel) {
      const ch = this.channel;
      this.channel = null;
      await this.supabase.removeChannel(ch);
    }
  }
}

export class QuickMatchClient {
  private channel: RealtimeChannel | null = null;
  private supabase: SupabaseClient;
  private matched = false;

  constructor(
    public readonly clientId: string,
    public readonly handle: string,
    private onMatched: (roomCode: string) => void,
    private onError?: (err: string) => void,
    supabaseClient?: SupabaseClient,
  ) {
    this.supabase = supabaseClient ?? getSupabaseClient();
  }

  async start(): Promise<void> {
    const channel = this.supabase.channel('arena-quickmatch-lobby', {
      config: {
        presence: { key: this.clientId },
        broadcast: { self: false },
      },
    });
    this.channel = channel;

    channel
      .on('presence', { event: 'sync' }, async () => {
        if (this.matched || !this.channel) return;
        const raw = this.channel.presenceState<RawPresenceRecord>();
        const pair = findQuickMatchPair(raw, this.clientId);
        if (pair?.isInitiator) {
          this.matched = true;
          const roomCode = generateRoomCode();
          await this.channel.send({
            type: 'broadcast',
            event: 'match_found',
            payload: {
              hostId: this.clientId,
              guestId: pair.partnerId,
              roomCode,
            },
          });
          await this.stop();
          this.onMatched(roomCode);
        }
      })
      .on('broadcast', { event: 'match_found' }, async ({ payload }) => {
        if (this.matched) return;
        if (payload?.guestId === this.clientId && typeof payload?.roomCode === 'string') {
          this.matched = true;
          await this.stop();
          this.onMatched(payload.roomCode);
        }
      });

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          clientId: this.clientId,
          handle: this.handle,
          joinedAt: Date.now(),
          fighterId: 'uncle-kopi',
          ready: false,
          rematchVote: 'none',
          status: 'searching',
        } satisfies RawPresenceRecord);
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        this.onError?.(`Quick Match connection error (${status})`);
      }
    });
  }

  async stop(): Promise<void> {
    if (this.channel) {
      const ch = this.channel;
      this.channel = null;
      await this.supabase.removeChannel(ch);
    }
  }
}

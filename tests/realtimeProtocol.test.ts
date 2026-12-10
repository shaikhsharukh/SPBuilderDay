import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createArenaSupabaseClient } from '@/net/supabaseClient';
import {
  RealtimeRoomClient,
  findQuickMatchPair,
  generateRoomCode,
  rankRoomParticipants,
} from '@/net/realtimeRoom';

function loadEnvLocal(): Record<string, string> {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return {};
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  const out: Record<string, string> = {};
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq > 0) {
      out[trimmed.slice(0, eq)] = trimmed.slice(eq + 1);
    }
  }
  return out;
}

describe('Room Cap & QuickMatch Pairing Protocol', () => {
  it('deterministically assigns slots 1 and 2 and marks 3rd+ participants as overflow', () => {
    const { participants, overflowClientIds } = rankRoomParticipants({
      c3: [
        {
          clientId: 'c3',
          handle: 'ThirdWheel',
          joinedAt: 300,
          fighterId: 'ah-beng',
          ready: false,
          rematchVote: 'none',
        },
      ],
      c1: [
        {
          clientId: 'c1',
          handle: 'Host',
          joinedAt: 100,
          fighterId: 'uncle-kopi',
          ready: true,
          rematchVote: 'none',
        },
      ],
      c2: [
        {
          clientId: 'c2',
          handle: 'Challenger',
          joinedAt: 200,
          fighterId: 'makcik-thunder',
          ready: true,
          rematchVote: 'none',
        },
      ],
    });

    expect(participants).toHaveLength(2);
    expect(participants[0]).toMatchObject({ clientId: 'c1', slot: 1 });
    expect(participants[1]).toMatchObject({ clientId: 'c2', slot: 2 });
    expect(overflowClientIds).toEqual(['c3']);
  });

  it('pairs quick-match players with single deterministic initiator', () => {
    const presence = {
      a: [
        {
          clientId: 'pA',
          handle: 'A',
          joinedAt: 100,
          fighterId: 'uncle-kopi' as const,
          ready: false,
          rematchVote: 'none' as const,
          status: 'searching' as const,
        },
      ],
      b: [
        {
          clientId: 'pB',
          handle: 'B',
          joinedAt: 150,
          fighterId: 'ah-beng' as const,
          ready: false,
          rematchVote: 'none' as const,
          status: 'searching' as const,
        },
      ],
    };

    expect(findQuickMatchPair(presence, 'pA')).toEqual({
      isInitiator: true,
      partnerId: 'pB',
    });
    expect(findQuickMatchPair(presence, 'pB')).toBeNull();
  });
});

async function waitUntil(predicate: () => boolean, timeoutMs = 5000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!predicate()) {
    if (Date.now() > deadline) {
      throw new Error(`Timed out waiting for condition after ${timeoutMs}ms`);
    }
    await new Promise((r) => setTimeout(r, 50));
  }
}

describe('Live Supabase Realtime Smoke Integration', () => {
  it('connects two real clients, enforces 2-player cap on 3rd, and syncs roast broadcast', async () => {
    const env = loadEnvLocal();
    const url = env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!url || !key) {
      throw new Error('Missing Supabase credentials in .env.local');
    }

    const code = generateRoomCode();
    const sb1 = createArenaSupabaseClient(url, key);
    const sb2 = createArenaSupabaseClient(url, key);
    const sb3 = createArenaSupabaseClient(url, key);

    let p2SawRoast = '';
    let p3RejectedFull = false;
    let p1Count = 0;

    const noop = () => {};
    const c1 = new RealtimeRoomClient(
      code,
      'test-p1',
      'KopiTester1',
      {
        onParticipantsChanged: (list) => {
          p1Count = list.length;
        },
        onRoomFull: noop,
        onMatchState: noop,
        onCombatEvents: noop,
        onRemoteInput: noop,
        onRoast: noop,
        onStartMatch: noop,
        onReturnToFighterSelect: noop,
        onGraceCountdown: noop,
        onForfeitTimeout: noop,
        onError: noop,
      },
      sb1,
    );

    const c2 = new RealtimeRoomClient(
      code,
      'test-p2',
      'BengTester2',
      {
        onParticipantsChanged: noop,
        onRoomFull: noop,
        onMatchState: noop,
        onCombatEvents: noop,
        onRemoteInput: noop,
        onRoast: (r) => {
          p2SawRoast = r.text;
        },
        onStartMatch: noop,
        onReturnToFighterSelect: noop,
        onGraceCountdown: noop,
        onForfeitTimeout: noop,
        onError: noop,
      },
      sb2,
    );

    const c3 = new RealtimeRoomClient(
      code,
      'test-p3',
      'ExtraSpectator3',
      {
        onParticipantsChanged: noop,
        onRoomFull: () => {
          p3RejectedFull = true;
        },
        onMatchState: noop,
        onCombatEvents: noop,
        onRemoteInput: noop,
        onRoast: noop,
        onStartMatch: noop,
        onReturnToFighterSelect: noop,
        onGraceCountdown: noop,
        onForfeitTimeout: noop,
        onError: noop,
      },
      sb3,
    );

    try {
      await c1.connect();
      await waitUntil(() => p1Count === 1, 8000);
      await c2.connect();
      await waitUntil(() => p1Count === 2, 8000);

      expect(p1Count).toBe(2);

      // 3rd client attempts to join full room
      await c3.connect().catch(() => {});
      await waitUntil(() => p3RejectedFull, 8000);
      expect(p3RejectedFull).toBe(true);

      // P1 broadcasts a Singlish roast -> P2 receives it live over Supabase Realtime!
      const sent = await c1.sendRoast({
        id: 'r-live-1',
        senderSlot: 1,
        senderHandle: 'KopiTester1',
        fighterId: 'uncle-kopi',
        roastId: 'open-1',
        text: 'Confirm plus chop you kena KO!',
        subtext: 'Guaranteed knockout',
        category: 'opening',
        timestamp: Date.now(),
      });
      expect(sent).toBe(true);

      await waitUntil(() => p2SawRoast === 'Confirm plus chop you kena KO!', 8000);
      expect(p2SawRoast).toBe('Confirm plus chop you kena KO!');
    } finally {
      await Promise.race([
        Promise.allSettled([c1.disconnect(), c2.disconnect(), c3.disconnect()]),
        new Promise((r) => setTimeout(r, 1500)),
      ]);
      await Promise.race([
        Promise.allSettled([
          sb1.realtime.disconnect(),
          sb2.realtime.disconnect(),
          sb3.realtime.disconnect(),
        ]),
        new Promise((r) => setTimeout(r, 1500)),
      ]);
    }
  }, 25000);
});

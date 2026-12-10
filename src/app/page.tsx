'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import { arcadeAudio } from '@/audio/arcadeAudio';
import ArcadeHud from '@/components/ArcadeHud';
import FighterSelect from '@/components/FighterSelect';
import LobbyScreen from '@/components/LobbyScreen';
import MoveListModal from '@/components/MoveListModal';
import PostMatchModal from '@/components/PostMatchModal';
import RoastBar from '@/components/RoastBar';
import { CombatEngine, FPS } from '@/game/combatEngine';
import { InputBuffer, createEmptyInputState } from '@/game/inputBuffer';
import {
  pickContextualRoast,
  pickRandomRoastForSlot,
} from '@/game/roasts';
import type {
  CombatEvent,
  FighterId,
  MatchSnapshot,
  PlayerInputState,
  PlayerSlot,
  RoastCategory,
  RoastEvent,
  RoomLifecycleState,
  RoomParticipant,
  SinglishRoast,
} from '@/game/types';
import {
  QuickMatchClient,
  RealtimeRoomClient,
  generateRoomCode,
  normalizeRoomCode,
} from '@/net/realtimeRoom';
import type { ScreenBubbleAnchor } from '@/scene/ArenaCanvas';

const ArenaCanvas = dynamic(() => import('@/scene/ArenaCanvas'), { ssr: false });

const RANDOM_HANDLES = [
  'KopiKing_SG',
  'YishunNinja',
  'AhMaCombo',
  'SambalLord',
  'ShiokStriker',
  'MBS_Brawler',
  'ChiongMaster',
  'LaksaFury',
];

function makeRandomHandle(): string {
  const base = RANDOM_HANDLES[Math.floor(Math.random() * RANDOM_HANDLES.length)];
  const num = Math.floor(10 + Math.random() * 89);
  return `${base}_${num}`;
}

function makeClientId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function HomePage() {
  const [clientId] = useState<string>(makeClientId);
  const [handle, setHandle] = useState<string>('KopiKing_SG');
  const [lifecycle, setLifecycle] = useState<RoomLifecycleState>('lobby');
  const [roomCode, setRoomCode] = useState<string>('');
  const [mySlot, setMySlot] = useState<PlayerSlot>(1);
  const [participants, setParticipants] = useState<RoomParticipant[]>([]);
  const [selectedFighter, setSelectedFighter] = useState<FighterId>('uncle-kopi');
  const [isReady, setIsReady] = useState<boolean>(false);
  const [isWarmup, setIsWarmup] = useState<boolean>(false);
  const [isQuickMatching, setIsQuickMatching] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [backend, setBackend] = useState<'webgpu' | 'webgl2' | null>(null);
  const [moveListOpen, setMoveListOpen] = useState<boolean>(false);
  const [roastDrawerOpen, setRoastDrawerOpen] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [compactRoasts, setCompactRoasts] = useState<boolean>(false);
  const [bannerText, setBannerText] = useState<string | null>(null);
  const [graceSecondsLeft, setGraceSecondsLeft] = useState<number | null>(null);
  const [cooldownMs, setCooldownMs] = useState<number>(0);
  const [contextualRoast, setContextualRoast] = useState<SinglishRoast | null>(null);
  const [activeRoasts, setActiveRoasts] = useState<Record<PlayerSlot, RoastEvent | null>>({
    1: null,
    2: null,
  });
  const [bubbleAnchors, setBubbleAnchors] = useState<[ScreenBubbleAnchor, ScreenBubbleAnchor]>([
    { slot: 1, xPercent: 30, yPercent: 38 },
    { slot: 2, xPercent: 70, yPercent: 38 },
  ]);

  const initialEngine = useRef<CombatEngine>(new CombatEngine('uncle-kopi', 'ah-beng', { isWarmup: true }));
  const [hudSnapshot, setHudSnapshot] = useState<MatchSnapshot>(() =>
    initialEngine.current.getSnapshot(),
  );

  // Refs for 60Hz loop & realtime callbacks
  const roomClientRef = useRef<RealtimeRoomClient | null>(null);
  const quickMatchRef = useRef<QuickMatchClient | null>(null);
  const engineRef = useRef<CombatEngine>(initialEngine.current);
  const snapshotRef = useRef<MatchSnapshot>(hudSnapshot);
  const inputBufferRef = useRef<InputBuffer>(new InputBuffer());
  const remoteInputRef = useRef<PlayerInputState>(createEmptyInputState());
  const remoteLatchedEdgesRef = useRef<{
    light: boolean;
    heavy: boolean;
    special1: boolean;
    special2: boolean;
    superMove: boolean;
  }>({
    light: false,
    heavy: false,
    special1: false,
    special2: false,
    superMove: false,
  });
  const visualEventsRef = useRef<CombatEvent[]>([]);
  const lifecycleRef = useRef(lifecycle);
  const mySlotRef = useRef(mySlot);
  const isWarmupRef = useRef(isWarmup);
  const graceRef = useRef(graceSecondsLeft);
  const participantsRef = useRef(participants);
  const selectedFighterRef = useRef(selectedFighter);
  const handleRef = useRef(handle);
  const matchStartingRef = useRef(false);

  lifecycleRef.current = lifecycle;
  mySlotRef.current = mySlot;
  isWarmupRef.current = isWarmup;
  graceRef.current = graceSecondsLeft;
  participantsRef.current = participants;
  selectedFighterRef.current = selectedFighter;
  handleRef.current = handle;

  const getSnapshot = useCallback(() => snapshotRef.current, []);
  const drainVisualEvents = useCallback(() => {
    if (visualEventsRef.current.length === 0) return [];
    const copy = visualEventsRef.current;
    visualEventsRef.current = [];
    return copy;
  }, []);

  const showTimedBanner = useCallback((text: string, ms = 1400) => {
    setBannerText(text);
    setTimeout(() => {
      setBannerText((cur) => (cur === text ? null : cur));
    }, ms);
  }, []);

  const handleIncomingRoast = useCallback((roast: RoastEvent) => {
    arcadeAudio.speakSinglish(roast.text, roast.fighterId, roast.roastId);
    setActiveRoasts((prev) => ({ ...prev, [roast.senderSlot]: roast }));
    if (lifecycleRef.current === 'in_match' && (mySlotRef.current === 1 || isWarmupRef.current)) {
      const ev = engineRef.current.triggerTaunt(roast.senderSlot);
      if (ev) visualEventsRef.current.push(ev);
    }
    setTimeout(() => {
      setActiveRoasts((prev) =>
        prev[roast.senderSlot]?.id === roast.id
          ? { ...prev, [roast.senderSlot]: null }
          : prev,
      );
    }, 3200);
  }, []);

  const processCombatEvents = useCallback(
    (events: CombatEvent[]) => {
      if (events.length === 0) return;
      visualEventsRef.current.push(...events);
      for (const ev of events) {
        arcadeAudio.playCombatEvent(ev);
        if (ev.callout && (ev.type === 'round_start' || ev.type === 'ko' || ev.type === 'double_ko' || ev.type === 'time_over' || ev.type === 'super')) {
          showTimedBanner(ev.callout, ev.type === 'round_start' ? 1100 : 1800);
        }
        // Highlight contextual Singlish roast on big plays!
        if (
          ev.attackerSlot === mySlotRef.current &&
          (ev.type === 'ko' || ev.type === 'super' || (ev.combo ?? 0) >= 3)
        ) {
          const suggestion = pickContextualRoast(
            ev.type,
            ev.combo ?? 3,
            selectedFighterRef.current,
          );
          setContextualRoast(suggestion);
          setTimeout(() => {
            setContextualRoast((cur) => (cur?.id === suggestion.id ? null : cur));
          }, 4500);
        } else if (ev.type === 'block' && ev.defenderSlot === mySlotRef.current) {
          const suggestion = pickContextualRoast('block', 1, selectedFighterRef.current);
          setContextualRoast(suggestion);
          setTimeout(() => {
            setContextualRoast((cur) => (cur?.id === suggestion.id ? null : cur));
          }, 4500);
        }
      }
    },
    [showTimedBanner],
  );

  const startLiveMatch = useCallback(
    (p1Fighter: FighterId, p2Fighter: FighterId, warmupMode: boolean) => {
      const engine = new CombatEngine(p1Fighter, p2Fighter, { isWarmup: warmupMode });
      engineRef.current = engine;
      const snap = engine.getSnapshot();
      snapshotRef.current = snap;
      setHudSnapshot(snap);
      setIsWarmup(warmupMode);
      setMoveListOpen(false);
      setGraceSecondsLeft(null);
      matchStartingRef.current = false;
      setLifecycle('in_match');
      roomClientRef.current?.setMatchActive(!warmupMode);
      if (!warmupMode) {
        arcadeAudio.playRoundBell();
        showTimedBanner('ROUND 1', 1200);
      }
    },
    [showTimedBanner],
  );

  const leaveRoom = useCallback(async () => {
    await quickMatchRef.current?.stop();
    quickMatchRef.current = null;
    setIsQuickMatching(false);

    await roomClientRef.current?.disconnect();
    roomClientRef.current = null;

    setParticipants([]);
    setIsReady(false);
    setIsWarmup(false);
    setGraceSecondsLeft(null);
    setMoveListOpen(false);
    setLifecycle('lobby');
    if (typeof window !== 'undefined' && window.location.search.includes('room=')) {
      window.history.replaceState({}, '', '/');
    }
  }, []);

  const joinRoomByCode = useCallback(
    async (rawCode: string) => {
      arcadeAudio.unlock();
      const code = normalizeRoomCode(rawCode);
      if (code.length < 4) {
        setStatusError('Please enter a valid room code (4-8 characters).');
        return;
      }

      setStatusError(null);
      await roomClientRef.current?.disconnect();

      const safeHandle = handleRef.current.trim() || makeRandomHandle();
      setHandle(safeHandle);

      try {
        const client = new RealtimeRoomClient(code, clientId, safeHandle, {
        onParticipantsChanged: (list, slot) => {
          setParticipants(list);
          if (slot) setMySlot(slot);

          // If solo player was warming up and P2 just arrived, transition to 1v1 Fighter Select
          if (isWarmupRef.current && list.length === 2 && lifecycleRef.current === 'in_match') {
            setIsWarmup(false);
            setIsReady(false);
            setLifecycle('fighter_select');
            showTimedBanner(`${list[1].handle} JOINED! PICK FIGHTERS!`, 2000);
            void roomClientRef.current?.updateFighterSelection(selectedFighterRef.current, false);
          }

          // Host auto-starts match when both players are locked in during fighter_select
          if (
            slot === 1 &&
            list.length === 2 &&
            lifecycleRef.current === 'fighter_select' &&
            !matchStartingRef.current
          ) {
            const p1 = list.find((p) => p.slot === 1);
            const p2 = list.find((p) => p.slot === 2);
            if (p1?.ready && p2?.ready) {
              matchStartingRef.current = true;
              void roomClientRef.current?.sendMatchStart(p1.fighterId, p2.fighterId);
              startLiveMatch(p1.fighterId, p2.fighterId, false);
            }
          }

          // Handle post-match rematch voting
          if (
            slot === 1 &&
            list.length === 2 &&
            lifecycleRef.current === 'post_match' &&
            !matchStartingRef.current
          ) {
            const p1 = list.find((p) => p.slot === 1);
            const p2 = list.find((p) => p.slot === 2);
            if (p1?.rematchVote === 'rematch' && p2?.rematchVote === 'rematch') {
              matchStartingRef.current = true;
              void roomClientRef.current?.updateRematchVote('none');
              void roomClientRef.current?.sendMatchStart(p1.fighterId, p2.fighterId);
              startLiveMatch(p1.fighterId, p2.fighterId, false);
            } else if (
              p1?.rematchVote === 'change_fighter' ||
              p2?.rematchVote === 'change_fighter'
            ) {
              matchStartingRef.current = true;
              void roomClientRef.current?.sendReturnToFighterSelect();
              setIsReady(false);
              setLifecycle('fighter_select');
              setTimeout(() => {
                matchStartingRef.current = false;
              }, 300);
            }
          }
        },
        onRoomFull: () => {
          setLifecycle('lobby');
          setStatusError(`Room ${code} is full (2/2 fighters active). Create a new room or try Quick Match!`);
        },
        onMatchState: (snap) => {
          if (mySlotRef.current === 2) {
            engineRef.current.loadSnapshot(snap);
            snapshotRef.current = snap;
            setHudSnapshot(snap);
            if (snap.phase === 'match_over' && lifecycleRef.current === 'in_match') {
              setLifecycle('post_match');
            }
          }
        },
        onCombatEvents: (evs) => {
          if (mySlotRef.current === 2) {
            processCombatEvents(evs);
          }
        },
        onRemoteInput: (input) => {
          remoteInputRef.current = input;
          if (input.light) remoteLatchedEdgesRef.current.light = true;
          if (input.heavy) remoteLatchedEdgesRef.current.heavy = true;
          if (input.special1) remoteLatchedEdgesRef.current.special1 = true;
          if (input.special2) remoteLatchedEdgesRef.current.special2 = true;
          if (input.superMove) remoteLatchedEdgesRef.current.superMove = true;
        },
        onRoast: (roast) => {
          handleIncomingRoast(roast);
        },
        onStartMatch: (p1F, p2F) => {
          void roomClientRef.current?.updateRematchVote('none');
          startLiveMatch(p1F, p2F, false);
        },
        onReturnToFighterSelect: () => {
          setIsReady(false);
          setLifecycle('fighter_select');
          void roomClientRef.current?.updateRematchVote('none');
          void roomClientRef.current?.updateFighterSelection(selectedFighterRef.current, false);
        },
        onGraceCountdown: (secs) => {
          setGraceSecondsLeft(secs);
        },
        onForfeitTimeout: (winnerSlot) => {
          const ev = engineRef.current.applyForfeit(winnerSlot);
          const snap = engineRef.current.getSnapshot();
          snapshotRef.current = snap;
          setHudSnapshot(snap);
          processCombatEvents([ev]);
          setGraceSecondsLeft(null);
          setLifecycle('post_match');
        },
        onError: (msg) => {
          setStatusError(msg);
        },
      });

        roomClientRef.current = client;
        setRoomCode(code);
        setIsReady(false);
        setIsWarmup(false);
        setLifecycle('fighter_select');

        await client.connect();
        if (client.wasRejectedAsFull()) return;
        await client.updateFighterSelection(selectedFighterRef.current, false);
      } catch (err) {
        roomClientRef.current = null;
        setLifecycle('lobby');
        setStatusError(
          err instanceof Error ? err.message : 'Unable to connect to Supabase Realtime room.',
        );
      }
    },
    [clientId, handleIncomingRoast, processCombatEvents, showTimedBanner, startLiveMatch],
  );

  // Pick up ?room=CODE invite URL on load & assign randomized handle
  useEffect(() => {
    setHandle(makeRandomHandle());
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam) {
        void joinRoomByCode(roomParam);
      }
    }
    return () => {
      void quickMatchRef.current?.stop();
      void roomClientRef.current?.disconnect();
    };
  }, [joinRoomByCode]);

  const fireRoast = useCallback(async (roast: SinglishRoast) => {
    const client = roomClientRef.current;
    const event: RoastEvent = {
      id: `roast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderSlot: mySlotRef.current,
      senderHandle: handleRef.current,
      fighterId: selectedFighterRef.current,
      roastId: roast.id,
      text: roast.text,
      subtext: roast.subtext,
      category: roast.category,
      timestamp: Date.now(),
    };
    if (client) {
      const sent = await client.sendRoast(event);
      if (sent) setContextualRoast(null);
    } else {
      handleIncomingRoast(event);
    }
  }, [handleIncomingRoast]);

  const fireCategoryRoast = useCallback(
    (category: RoastCategory) => {
      if (category === 'signature' && contextualRoast) {
        void fireRoast(contextualRoast);
        return;
      }
      const chosen = pickRandomRoastForSlot(category, selectedFighterRef.current);
      void fireRoast(chosen);
    },
    [contextualRoast, fireRoast],
  );

  // Global keyboard bindings + window blur safety (FR-017)
  useEffect(() => {
    const isTypingInInput = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingInInput(e.target)) return;
      arcadeAudio.unlock();

      if (e.code === 'KeyH' || e.code === 'Tab') {
        if (lifecycleRef.current === 'in_match') {
          e.preventDefault();
          setMoveListOpen((v) => !v);
        }
        return;
      }
      if (e.code === 'KeyM') {
        const next = !arcadeAudio.isMuted();
        arcadeAudio.setMuted(next);
        setMuted(next);
        return;
      }
      if (e.code === 'KeyN' && lifecycleRef.current === 'in_match') {
        setCompactRoasts((v) => !v);
        return;
      }
      if (e.code === 'KeyT' && lifecycleRef.current === 'in_match') {
        setRoastDrawerOpen((v) => !v);
        return;
      }

      if (e.code === 'Digit1') {
        void fireCategoryRoast('opening');
        return;
      }
      if (e.code === 'Digit2') {
        void fireCategoryRoast('mid_fight');
        return;
      }
      if (e.code === 'Digit3') {
        void fireCategoryRoast('flex');
        return;
      }
      if (e.code === 'Digit4') {
        void fireCategoryRoast('ko');
        return;
      }
      if (e.code === 'KeyR') {
        void fireCategoryRoast('signature');
        return;
      }

      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) &&
        lifecycleRef.current === 'in_match'
      ) {
        e.preventDefault();
      }
      inputBufferRef.current.handleKeyDown(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      inputBufferRef.current.handleKeyUp(e.code);
    };

    const clearOnBlur = () => {
      inputBufferRef.current.clearAllInputs();
    };

    const onVisibility = () => {
      if (document.hidden) clearOnBlur();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearOnBlur);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearOnBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [fireCategoryRoast]);

  // Fixed 60Hz Simulation + 20Hz Network Sync Loop
  useEffect(() => {
    if (lifecycle !== 'in_match') return;

    let frameCounter = 0;
    let lastP2SentKey = '';
    const tickMs = 1000 / FPS;

    const timer = setInterval(() => {
      frameCounter += 1;

      const cooldownRem = roomClientRef.current?.getRoastCooldownRemainingMs() ?? 0;
      setCooldownMs(cooldownRem);

      if (graceRef.current !== null) return; // Paused during 15s reconnect grace

      const slot = mySlotRef.current;
      const mySnap = snapshotRef.current;
      const myFacing = mySnap.fighters[slot - 1].facing;
      const { input: myInput } = inputBufferRef.current.sampleFrame(myFacing);

      if (slot === 1 || isWarmupRef.current) {
        const p2Latched = remoteLatchedEdgesRef.current;
        const p2In: PlayerInputState = isWarmupRef.current
          ? createEmptyInputState()
          : {
              ...remoteInputRef.current,
              light: p2Latched.light,
              heavy: p2Latched.heavy,
              special1: p2Latched.special1,
              special2: p2Latched.special2,
              superMove: p2Latched.superMove,
            };
        remoteLatchedEdgesRef.current = {
          light: false,
          heavy: false,
          special1: false,
          special2: false,
          superMove: false,
        };

        const events = engineRef.current.step(myInput, p2In);
        const updated = engineRef.current.getSnapshot();
        snapshotRef.current = updated;

        if (events.length > 0) {
          processCombatEvents(events);
          if (!isWarmupRef.current) {
            void roomClientRef.current?.sendCombatEvents(events);
          }
        }

        // Update HUD at 30Hz and Broadcast state at 20Hz
        if (frameCounter % 2 === 0 || events.length > 0 || updated.phase === 'match_over') {
          setHudSnapshot(updated);
        }
        if (!isWarmupRef.current && (frameCounter % 3 === 0 || events.length > 0 || updated.phase === 'match_over')) {
          void roomClientRef.current?.sendMatchState(updated);
        }

        if (updated.phase === 'match_over' && !isWarmupRef.current) {
          setLifecycle('post_match');
        }
      } else {
        // P2 sends edge attacks immediately + held input heartbeat at 20Hz
        const hasEdge =
          myInput.light ||
          myInput.heavy ||
          myInput.special1 ||
          myInput.special2 ||
          myInput.superMove;
        const heldKey = `${myInput.left}${myInput.right}${myInput.up}${myInput.down}${myInput.block}`;
        if (hasEdge || heldKey !== lastP2SentKey || frameCounter % 3 === 0) {
          lastP2SentKey = heldKey;
          void roomClientRef.current?.sendP2Input(myInput);
        }
      }
    }, tickMs);

    return () => clearInterval(timer);
  }, [lifecycle, processCombatEvents]);

  const handleCreateRoom = () => {
    const code = generateRoomCode();
    void joinRoomByCode(code);
  };

  const handleStartQuickMatch = async () => {
    arcadeAudio.unlock();
    setStatusError(null);
    const safeHandle = handle.trim() || makeRandomHandle();
    setHandle(safeHandle);
    setIsQuickMatching(true);

    try {
      const qm = new QuickMatchClient(
        clientId,
        safeHandle,
        (matchedCode) => {
          setIsQuickMatching(false);
          quickMatchRef.current = null;
          void joinRoomByCode(matchedCode);
        },
        (err) => {
          setIsQuickMatching(false);
          setStatusError(err);
        },
      );
      quickMatchRef.current = qm;
      await qm.start();
    } catch (err) {
      quickMatchRef.current = null;
      setIsQuickMatching(false);
      setStatusError(
        err instanceof Error ? err.message : 'Unable to start Quick Match.',
      );
    }
  };

  const handleCancelQuickMatch = async () => {
    await quickMatchRef.current?.stop();
    quickMatchRef.current = null;
    setIsQuickMatching(false);
  };

  const p1 = participants.find((p) => p.slot === 1);
  const p2 = participants.find((p) => p.slot === 2);

  if (lifecycle === 'lobby') {
    return (
      <LobbyScreen
        handle={handle}
        onChangeHandle={setHandle}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={(c) => void joinRoomByCode(c)}
        onStartQuickMatch={() => void handleStartQuickMatch()}
        onCancelQuickMatch={() => void handleCancelQuickMatch()}
        isQuickMatching={isQuickMatching}
        statusError={statusError}
        onDismissError={() => setStatusError(null)}
        onRandomHandle={() => setHandle(makeRandomHandle())}
      />
    );
  }

  if (lifecycle === 'fighter_select') {
    return (
      <FighterSelect
        roomCode={roomCode}
        mySlot={mySlot}
        participants={participants}
        selectedFighter={selectedFighter}
        isReady={isReady}
        noticeText={bannerText}
        onSelectFighter={(fid) => {
          setSelectedFighter(fid);
          void roomClientRef.current?.updateFighterSelection(fid, isReady);
        }}
        onToggleReady={() => {
          const next = !isReady;
          setIsReady(next);
          void roomClientRef.current?.updateFighterSelection(selectedFighter, next);
        }}
        onEnterWarmup={() => startLiveMatch(selectedFighter, 'makcik-thunder', true)}
        onPreviewRoast={(txt, fid, rid) => arcadeAudio.speakSinglish(txt, fid, rid)}
        onLeaveRoom={() => void leaveRoom()}
      />
    );
  }

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#070517] select-none">
      {/* Three.js WebGPU 3D Arena */}
      <ArenaCanvas
        getSnapshot={getSnapshot}
        drainVisualEvents={drainVisualEvents}
        onBackendReady={setBackend}
        onBubbleAnchors={setBubbleAnchors}
      />

      {/* Arcade Health / Super / Timer / Roast Bubbles HUD */}
      <ArcadeHud
        snapshot={hudSnapshot}
        p1Handle={p1?.handle ?? handle}
        p2Handle={p2?.handle ?? 'Challenger'}
        mySlot={mySlot}
        roomCode={roomCode}
        backend={backend}
        activeRoasts={activeRoasts}
        bubbleAnchors={bubbleAnchors}
        compactRoasts={compactRoasts}
        bannerText={bannerText}
        graceSecondsLeft={graceSecondsLeft}
        muted={muted}
        onToggleMute={() => {
          const next = !muted;
          arcadeAudio.setMuted(next);
          setMuted(next);
        }}
        onOpenMoveList={() => setMoveListOpen(true)}
        onLeaveRoom={() => void leaveRoom()}
      />

      {/* Bottom Singlish Quick-Roast Bar */}
      <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex justify-center px-4">
        <RoastBar
          myFighterId={hudSnapshot.fighters[mySlot - 1]?.fighterId ?? selectedFighter}
          contextualRoast={contextualRoast}
          cooldownRemainingMs={cooldownMs}
          compactMode={compactRoasts}
          drawerOpen={roastDrawerOpen}
          onToggleDrawer={() => setRoastDrawerOpen((v) => !v)}
          onToggleCompact={() => setCompactRoasts((v) => !v)}
          onFireRoast={(r) => void fireRoast(r)}
          onFireCategory={fireCategoryRoast}
        />
      </div>

      {/* Move List Modal */}
      {moveListOpen && (
        <MoveListModal
          fighterId={hudSnapshot.fighters[mySlot - 1]?.fighterId ?? selectedFighter}
          onClose={() => setMoveListOpen(false)}
        />
      )}

      {/* Post-Match Winner & Rematch Summary */}
      {lifecycle === 'post_match' && (
        <PostMatchModal
          snapshot={hudSnapshot}
          participants={participants}
          mySlot={mySlot}
          onVoteRematch={() => {
            const myVote =
              participants.find((p) => p.slot === mySlot)?.rematchVote === 'rematch'
                ? 'none'
                : 'rematch';
            void roomClientRef.current?.updateRematchVote(myVote);
          }}
          onChangeFighter={() => {
            void roomClientRef.current?.updateRematchVote('change_fighter');
          }}
          onLeaveRoom={() => void leaveRoom()}
        />
      )}
    </main>
  );
}

# Feature Specification: Singlish 3D Online 1v1 Arcade Fighter

**Feature Branch**: `001-singlish-3d-fighter`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "i wan you to build a really cool looking web app using supabase realtime, it needs to be 3d two play online game maybe you can use threejs webgpu to make a streetfighter like game which also have option to rost each other in singlish slang and show different move, there are able to fight with each other, for now only keep 2 player 1 vs 1 oninefighting arcade game like street fighter, need to be amazing looking awsome game with good roasting slang"

## Clarifications

### Session 2026-12-10

- Q: How should players execute special moves and super finishers during a match? → A: Accessible Keys + Optional Motion Inputs (dedicated directional + Special/Super buttons for instant execution, plus optional classic quarter-circle motion combos).
- Q: How should Singlish roasts be triggered and presented during matches? → A: Curated Singlish Packs + Arcade Voice/SFX Punchlines (categorized one-tap/hotkey presets only—no free-form text chat—with comic bubbles, banners, taunt poses, spoken/arcade audio punchlines, and an audio mute toggle).
- Q: How many playable fighters and 3D stages should the initial release include? → A: 3 Distinct Singapore-Inspired 3D Fighters + 1 Showstopper 3D Stage (three contrasting archetypes inside one richly animated neon Hawker-meets-Marina-Skyline arcade arena).
- Q: How should round timer, roast cooldown, and mid-match opponent disconnects be handled? → A: 60s Rounds + 15s Reconnect Grace (Forfeit Victory on Timeout) + 2s Roast Cooldown.
- Q: Which device and input platforms should v1 target? → A: Desktop Keyboard Only for v1 (focus 100% on desktop keyboard combat controls and full-screen 3D visuals, showing a friendly desktop-recommended notice on small/touch screens).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 1v1 Online Lobby & Instant Match Entry (Priority: P1)

Two players open the web application from separate devices, enter a custom arcade nickname (or keep a generated handle), and quickly pair into a private or public 1-vs-1 match room. One player can create a room to receive a shareable room code and invite link, while the second player joins directly via that code/link—or both players can use Quick Match to get paired automatically. Once both slots in the 1-vs-1 room are filled and fighters are locked in, the game transitions both players synchronously into the 3D fighting stage.

**Why this priority**: Real-time two-player pairing is the foundational entry point; without reliable 1-vs-1 room entry, no online duel can occur.

**Independent Test**: Open two independent browser sessions, create a room in Session A, join with the room code or link in Session B, select fighters, confirm ready, and verify both sessions enter Round 1 together while a third session trying to join is rejected as full.

**Acceptance Scenarios**:

1. **Given** Player 1 opens the application on the home arcade screen, **When** they choose "Create Match", **Then** a unique room code and copyable invite link are generated and Player 1 enters the 1-vs-1 waiting room.
2. **Given** Player 2 has the room code or invite link, **When** they enter the code or open the link, **Then** they occupy the Player 2 slot and both players immediately see each other's display name, connection status, and fighter selection updates.
3. **Given** a 1-vs-1 room already has two connected players, **When** a third visitor attempts to join using that room code or link, **Then** the system prevents entry and displays a clear message stating the 1-vs-1 match is full.
4. **Given** two players are looking for an opponent without sharing a code, **When** both select "Quick Match", **Then** they are automatically paired into an available 1-vs-1 room and advance to Fighter Select.

---

### User Story 2 - 3D Arcade 1v1 Combat & Distinct Fighter Movesets (Priority: P1)

Inside the 3D battle arena, two players face off in classic side-view arcade fighting combat across a best-of-3 rounds match. Players control their 3D fighter's movement (walk forward/back, jump, crouch), guard/block incoming attacks, execute light and heavy strikes, trigger distinct signature special moves, and unleash a dramatic super finisher once their super meter fills. Every move features distinct 3D animations, impact hit sparks, block effects, screen-shake feedback, and synchronized health bars, combo counters, super meters, and round timers—paired with an accessible Move List guide so players immediately see and learn every fighter's moves.

**Why this priority**: Responsive 1-vs-1 arcade combat with visibly distinct moves and high-impact 3D presentation is the core gameplay promise.

**Independent Test**: In a connected 1-vs-1 match, have both players move, block, land light/heavy attacks, trigger special and super moves listed in the Move List, and complete a full best-of-3 match through KO/Time-Over to a synchronized Winner screen.

**Acceptance Scenarios**:

1. **Given** a match has started Round 1, **When** a player triggers movement, jump, crouch, block, basic attacks, or special/super moves, **Then** their 3D fighter performs the corresponding animation and strike visual effect while the opponent sees the synchronized action, visual effect, and resulting damage or block reaction in real time.
2. **Given** a player lands consecutive unblocked attacks, **When** strikes connect, **Then** the defender's health drops, hit sparks and hit-stop/camera punch trigger, the attacker's combo counter increments, and both fighters accumulate super meter energy.
3. **Given** a player views the Fighter Select screen or opens the in-match Move List panel, **When** they inspect their chosen fighter, **Then** every basic, defensive, special, and super move is clearly shown with its move name, command input, and special properties.
4. **Given** either fighter's health reaches zero or the round timer reaches zero, **When** the round ends, **Then** both players see a synchronized "KO" or "TIME OVER" dramatic slow-motion sequence, updated round win indicators, and automatic transition to the next round or final Match Winner screen (first to 2 round wins).

---

### User Story 3 - Singlish Roasting & Taunt Banter System (Priority: P2)

At any point during Fighter Select, pre-round intros, live combat, or post-round victory celebrations, either player can roast their opponent in authentic, punchy Singlish slang using curated quick-fire packs (no slow mid-fight typing required). Players fire roasts instantly via dedicated hotkeys or a quick-select roast wheel/bar organized by mood and moment (such as Opening Trash Talk, Mid-Fight Burn, Block/Counter Flex, and KO Roast). Triggering a roast displays an expressive arcade callout banner and comic speech bubble on both screens, plays a punchy spoken/arcade audio callout (with an easy mute toggle), triggers a fighter taunt animation when the character is not mid-attack or stunned, and surfaces context-aware Singlish roast suggestions after big combos, blocked specials, or round KOs.

**Why this priority**: Singlish roasting is the signature personality feature that makes every 1-vs-1 duel memorable, hilarious, and distinctly local.

**Independent Test**: Trigger Singlish roasts from both Player 1 and Player 2 during Fighter Select, active combat, and post-KO screens, verifying both screens display the synchronized Singlish line, speaker attribution, visual banner/bubble, and taunt animation without disrupting combat controls or hiding health bars.

**Acceptance Scenarios**:

1. **Given** two players are in Fighter Select, round intro, active combat, or victory screen, **When** a player triggers a Singlish roast via hotkey or click, **Then** both players see the Singlish roast callout attributed to that player alongside a matching character taunt animation (when the fighter is in an eligible neutral or post-round state).
2. **Given** a player lands a 3+ hit combo, blocks a special move, or wins a round, **When** that combat milestone occurs, **Then** context-matched Singlish roast prompts (e.g., combo burns or KO flexes) highlight briefly for instant one-key firing.
3. **Given** a player attempts to trigger roasts repeatedly in rapid succession, **When** the roast cooldown period is active, **Then** consecutive sends are briefly throttled with a visible cooldown indicator so callouts remain readable and do not clutter the arena.
4. **Given** a player wants minimal visual distraction during intense exchanges, **When** they toggle compact roast display mode, **Then** incoming roasts appear neatly near the screen edge without obscuring either fighter or active attacks.

---

### User Story 4 - Distinct Playable Roster & High-Impact Arcade Visuals (Priority: P2)

Players choose from 3 distinct, colorful 3D fighters—covering contrasting arcade styles (balanced striker, fast rushdown, heavy powerhouse), each with a bold silhouette, unique Singapore-inspired persona, distinct special/super move animations, and character-specific Singlish roast lines—fighting inside one vivid, showstopper 3D Singapore-themed arcade stage (neon Hawker-meets-Marina-Skyline atmosphere) with dramatic lighting, glowing weapon/energy trails, and stylized arcade callouts ("SHIOK!", "CHIO COMBO!", "PAISEH!", "KENA WHACK!"). Mirror matches automatically give Player 2 a clear alternate color scheme and energy tint so both fighters stand out sharply.

**Why this priority**: Exceptional 3D arcade visuals, fighter variety, and distinct move visuals directly fulfill the requirement for an "amazing looking" Street-Fighter-style web experience.

**Independent Test**: Cycle through every fighter on the Fighter Select screen and fight both mixed matchups and a mirror match, verifying distinct 3D models, distinct special-move visual effects, distinct move lists, and clear alternate colors in mirror matches.

**Acceptance Scenarios**:

1. **Given** a player is on the Fighter Select screen, **When** they preview each fighter in the roster, **Then** the screen renders that fighter's 3D model, displays their combat style profile (speed, power, range), lists their unique special and super moves, and previews signature Singlish catchphrases.
2. **Given** both players pick the exact same fighter, **When** the match loads into the 3D arena, **Then** Player 2 automatically receives a high-contrast alternate color palette and aura tint so both fighters remain unmistakably distinguishable.
3. **Given** a player executes a special move or super finisher, **When** the move activates, **Then** distinct energy trails, dramatic lighting/camera emphasis, and a bold arcade move-name callout render cleanly for both players.

---

### User Story 5 - Waiting-Room Solo Warm-Up & Post-Match Rematch Loop (Priority: P3)

While Player 1 waits in a newly created room for Player 2 to arrive, Player 1 can practice their chosen fighter's movements, special moves, and Singlish roasts against a resetting arena training dummy right inside the room, transitioning seamlessly as soon as Player 2 joins. After a match ends, both players see a post-match summary highlighting rounds won, max combo, special moves landed, and best roast moments, with instant one-click options to Rematch or Switch Fighters within the same room.

**Why this priority**: Keeps waiting players engaged, makes move discovery effortless, and enables rapid consecutive duels without tedious re-inviting.

**Independent Test**: Create a room as Player 1, test attacks/specials/roasts against the warm-up dummy before Player 2 joins, then complete a 2-player match and verify both players can vote "Rematch" to reset cleanly into a new match or "Change Fighter" to return to the room's Fighter Select screen.

**Acceptance Scenarios**:

1. **Given** Player 1 created a room and Player 2 has not yet joined, **When** Player 1 enters the warm-up arena, **Then** Player 1 can move, practice every move in their move list, see combo/damage popups on a training dummy, and preview Singlish roasts until Player 2 joins.
2. **Given** Player 2 joins while Player 1 is in warm-up, **When** Player 2 connects to the room, **Then** Player 1 is smoothly notified and transitioned to the 1-vs-1 Fighter Select / match-ready flow.
3. **Given** a 1-vs-1 match finishes with a declared winner, **When** both players click "Rematch", **Then** round scores, health, super meters, and fighter positions reset cleanly to Round 1 without leaving the room.
4. **Given** a post-match summary screen is displayed, **When** either player chooses "Change Fighter" and the other agrees (or leaves), **Then** connected players return to Fighter Select inside the same room or exit cleanly to the lobby.

### Edge Cases

- **Opponent Disconnection Mid-Match**: If one player loses connection or closes their tab during an active round, the remaining player sees a clear "Opponent Connection Lost — Waiting to Reconnect" countdown for a 15-second grace period; if the opponent does not return within 15 seconds, the remaining player is awarded a forfeit match victory with options to wait in the room for a new challenger or return to the lobby.
- **Simultaneous Double-KO or Timer Expiration**: If both fighters drop to 0 health on the exact same exchange, both screens show "DOUBLE KO" with neither side unfairly awarded a solo win; if the round timer hits zero, the fighter with the higher remaining health percentage wins the round (or "DRAW" if equal).
- **Invalid, Expired, or Full Room Access**: Attempting to join a nonexistent, closed, or already-full (2/2) room presents a friendly arcade notice and quick links to create a new room or enter Quick Match.
- **Roast Spam & Screen Obscuration**: Rapidly mashing roast keys cannot flood the screen or delay combat responsiveness because per-player roast cooldowns throttle broadcasts and roast callouts sit in dedicated non-blocking HUD/bubble zones.
- **Window Focus Loss & Held Inputs**: If a player switches tabs or clicks outside the game window while holding movement/guard keys, all held directional and attack inputs reset cleanly upon focus loss so characters do not get stuck walking or blocking endlessly.
- **Connection Jitter & Sync Consistency**: If brief connection delays occur, match visuals reconcile cleanly without divergent round winners, stuck animations, or mismatched health totals at round end.
- **Mobile or Narrow-Viewport Access**: If a visitor opens the app on a mobile phone or narrow touch screen, the app displays a friendly desktop-recommended arcade notice explaining keyboard controls are required for matches while still keeping the lobby/fighter preview legible.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST enforce strictly two-player 1-vs-1 online rooms, allowing at most 2 active players per room and rejecting any additional join attempts with a clear "Room Full" notice.
- **FR-002**: System MUST let players join immediately using a customizable display handle (with a playful auto-generated default) via three entry paths: "Create Private Room" (generating a unique room code and shareable invite link), "Join by Code/Link", and "Quick Match" automatic 2-player pairing.
- **FR-003**: System MUST provide an initial roster of 3 distinct playable 3D fighters representing contrasting combat archetypes (balanced, rushdown, powerhouse), each featuring unique visual character design, distinct combat attributes (speed, power, reach), unique special and super moves, and character-flavored Singlish catchphrases.
- **FR-004**: System MUST automatically assign a visually distinct alternate color palette and visual accent to Player 2 when both players select the same fighter (mirror match).
- **FR-005**: System MUST present a real-time 3D arcade fighting arena set in a richly detailed Singapore-themed stage (neon Hawker-meets-Marina-Skyline atmosphere) viewed from a classic side-angle battle camera with dynamic lighting, animated 3D fighter models, combat visual effects (hit sparks, block shields, energy trails, knockback flashes, KO zoom/slow-motion), and an arcade HUD displaying player handles, health bars, super meters, combo counters, round win pips, and a countdown timer.
- **FR-006**: System MUST support core Street-Fighter-style combat mechanics for both players: forward/back movement, jump, crouch, standing and crouching block/guard (mitigating damage), light and heavy strikes, at least 2 unique special moves per fighter, and 1 high-impact super/finisher move unlocked when the super meter is full, executable via both accessible dedicated directional/Special/Super buttons and optional classic quarter-circle motion combos.
- **FR-007**: System MUST include an easily accessible Move List guide (visible on Fighter Select and toggleable during warm-up/matches) that displays each fighter's move names, both accessible key binds and optional motion-combo commands, move type (Basic, Special, Super), and brief effect notes.
- **FR-008**: System MUST synchronize fighter positions, facing direction, active moves, hit/block results, health values, super meters, round timer, round outcomes, and Singlish roasts across both connected players' screens in real time.
- **FR-009**: System MUST run a best-of-3 rounds match structure (first to win 2 rounds wins the match) with a 60-second round timer, handling KO, Double-KO, and Time-Over conditions consistently on both players' screens.
- **FR-010**: System MUST provide a Singlish Roasting & Banter feature driven strictly by curated quick-fire roast packs (no free-form text chat during matches) accessible via keyboard hotkeys and clickable quick-roast UI controls during Fighter Select, pre-round intros, active combat, and post-round/match victory phases.
- **FR-011**: System MUST include a curated library of at least 16 authentic, humorous Singlish slang roasts organized across combat contexts (Opening Trash Talk, Mid-Fight Burn, Guard/Comeback Flex, and KO Victory Roast), plus character-specific signature lines.
- **FR-012**: System MUST display each triggered Singlish roast prominently on both players' screens via stylized arcade speech bubbles/callout banners, play a punchy spoken/arcade audio punchline (with an accessible mute toggle), trigger an expressive character taunt gesture when the fighter is in a neutral/idle or post-round state, and highlight contextual roast suggestions after major combat moments (combos, blocked specials, KOs).
- **FR-013**: System MUST enforce a 2-second per-player cooldown between consecutive roast broadcasts with visual cooldown feedback and provide a compact roast HUD option so roasts remain fun and readable without blocking gameplay visibility.
- **FR-014**: System MUST offer an interactive solo warm-up arena inside a created room while Player 1 waits for Player 2, allowing live practice of movement, special moves, combo counters, and Singlish roasts against a training dummy until Player 2 joins.
- **FR-015**: System MUST detect player disconnection during a match, display a 15-second reconnection countdown to the connected player, and award a forfeit victory with options to start a fresh room wait or return to the lobby if the opponent does not reconnect before the 15-second grace window expires.
- **FR-016**: System MUST display a post-match summary screen showing the winning fighter, round breakdown, match highlights (max combo, special moves landed, roasts fired), and instant "Rematch", "Change Fighter", and "Back to Lobby" actions.
- **FR-017**: System MUST target desktop keyboard controls as the sole combat control scheme for v1—with clear on-screen key legends, clickable quick-roast/UI buttons, automatic clearing of active movement/attack inputs when the game window loses focus, and a friendly desktop-recommended notice when opened on small or touch-only screens.

### Key Entities

- **Match Room**: An isolated 1-vs-1 online match session with a unique room code, match mode (private or quick match), lifecycle state (waiting, fighter-select, in-round, round-transition, post-match, closed), fixed best-of-3 / 60-second round structure, and exactly two player slots.
- **Player Participant**: One of the two human players in a room, holding slot identity (Player 1 or Player 2), display handle, connection/presence state, selected fighter identifier, alternate palette flag, and ready/rematch selection state.
- **Fighter Profile**: Definition of a playable 3D fighter including character name, Singapore-inspired arcade persona, visual styling, combat stat profile, complete list of basic/special/super moves, and signature Singlish voice/text lines.
- **Combat Move**: An individual action available to a fighter, specifying move name, category (movement, guard, basic strike, special, super), command inputs, damage/chip/meter values, hit/block properties, and visual effect callout cues.
- **Singlish Roast**: A curated banter entry containing authentic Singlish text, category (opening, mid-fight, counter/block, victory), optional fighter affinity, and stylized callout flair.
- **Match State Snapshot**: Synchronized combat state tracking current round number, remaining round clock, each fighter's position, health, super meter, active move state, combo count, round wins, and recent roast events.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Two players can open the application, pair into a 1-vs-1 room (via code/link or Quick Match), pick fighters, and begin Round 1 in under 30 seconds.
- **SC-002**: Combat moves, damage/block feedback, and Singlish roasts triggered by one player appear on the opponent's screen within 0.2 seconds under typical broadband internet conditions, keeping exchanges responsive and legible.
- **SC-003**: 100% of completed 1-vs-1 matches conclude with identical round scores, KO/Time-Over results, and declared winners on both players' screens.
- **SC-004**: 100% of playable fighters provide a complete, visibly distinct move set (movement, block, light/heavy attacks, at least 2 specials, and 1 super finisher) documented in the Move List and executable in both solo warm-up and live 1-vs-1 matches.
- **SC-005**: Players can trigger at least 16 distinct Singlish roasts across match phases in 1 click or 1–2 keystrokes without abandoning their combat controls.
- **SC-006**: On modern desktop browsers, the 3D fighting stage and arcade effects maintain smooth, uninterrupted visual motion throughout a full best-of-3 match with zero overlapping display elements obscuring health bars, timers, or fighters.
- **SC-007**: At least 85% of first-time players can pair with an opponent, execute at least one special move, and send at least one Singlish roast during their first match using only the built-in Move List and on-screen cues.

## Assumptions

- Scope is strictly limited to 2-player 1-vs-1 online matches (plus in-room solo warm-up while waiting for Player 2); >2 player lobbies, spectator modes, tournaments, persistent user accounts, and single-player AI campaigns are out of scope for this release.
- Players use modern desktop or laptop web browsers capable of displaying real-time 3D visuals, with keyboard controls and active internet connections; mobile/touch combat controls are explicitly out of scope for v1.
- Instant guest entry with custom display handles is the default access pattern so two players can duel immediately without registration barriers.
- Singlish roasting relies on curated, high-craft Singaporean slang packs (including contextual combat triggers and character-specific lines) rather than free-form typed text chat during active fights, preserving fast one-key combat flow and playful sportsmanship.
- Visual polish, dynamic camera framing, arcade sound/feedback cues, and authentic Singapore-inspired aesthetics (e.g., iconic local slang, lively stage themes, and arcade typography) are core quality expectations rather than optional extras.

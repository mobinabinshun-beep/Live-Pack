# NUGS LCD Arcade runtime audit

- Date: 2026-12-19
- Scope: source inspection only; no manual browser QA performed.
- Runtime repository: `mobinabinshun-beep/Live-Pack`
- Design baseline: `mobinabinshun-beep/Danesh-NU-Library-Repository-NUGS/domains/nugs-lcd-pixel-arcade-game-factory-fa.md`
- Tracking issue: https://github.com/mobinabinshun-beep/Live-Pack/issues/16

## Runtime topology found

| Surface | File | Current role | Games |
|---|---|---|---|
| Generation 1 core runtime | `nu-games.js` | Wallet-aware core game runtime | Bubble Hunt, Mana Collector, Chaos Attack |
| Standalone mini-games | `random-games.html` | Separate canvas page; local-only high scores | Pixel F1 / Overtake, Pixel Tank Battle, Pixel Blocks / Line Clear, Pixel Pong |
| Navigation | `index.html` | Library and menu entry point | Links to `random-games.html` through `#menu-random-games` |

The standalone page explicitly states that its scores stay in the browser and do not touch the shared Wallet. Preserve that boundary unless a separately approved integration contract is introduced.

## Contract comparison: standalone mini-games

| Factory requirement | Evidence in current standalone page | Assessment |
|---|---|---|
| Game shell: menu, guide, pause/resume, restart, result, settings, exit | Menu, pause, restart, exit, status text exist; no dedicated settings or per-game help screen found in inspected file | Partial |
| Explicit state machine: READY, PLAYING, PAUSED, GAME_OVER, LEVEL_TRANSITION | State is represented by booleans `active`, `paused`, `over`; no explicit transition table or validation | Partial |
| Input adapter and controlled repeat/remapping | Keyboard and pointer buttons call a shared `action` function; no remapping or repeat policy found | Partial |
| Fixed-step simulation independent of FPS | `requestAnimationFrame` supplies a clamped variable `dt`; gameplay advances by elapsed-time thresholds | Gap: not a fixed-step clock |
| Logical grid / shared grid world | Blocks uses a 10×20 grid; other games use hard-coded canvas coordinates | Partial / per-game |
| Renderer profiles and crisp scaling | Canvas is 640×420 and CSS uses `image-rendering: pixelated`; drawing uses primitive shapes | Partial |
| Collision rules covered by unit tests | Collision logic exists for blocks and game-specific hit checks; no associated unit-test evidence inspected | Unverified |
| Score / high score and versioned persistence | Best scores use `localStorage` key `nu-random-games-v1`; no schema version or migration found | Partial |
| Seeded RNG and replay | Uses `Math.random()` for traffic, pieces, and enemy movement; no seed/replay contract found | Gap |
| Asset manifest with source/license/hash | Current art is drawn from canvas primitives; no manifest found in this page | Not applicable to current primitives; required before external assets |
| Accessibility | Native buttons, canvas label, live status region and touch controls exist; no full keyboard/focus/reduced-motion audit performed | Partial / unverified |
| Build, QA and release evidence | Source page alone does not establish a tested artifact or manual acceptance | Not established |

## Canonical sequence and classification

The factory baseline marks its catalogue as `NOT-IMPLEMENTED / NOT-PLAYABLE` and names **N.U Snake** as the first vertical slice, followed by Tank Grid and Overtake. Paddle and Wall Break are later catalogue entries, not the first milestone.

The four games in `random-games.html` must therefore not be silently treated as canonical factory implementations. First decide whether they are:
1. a separate Generation 1 experimental mini-game surface; or
2. prototypes to be migrated into the canonical LCD Arcade contract.

Until that decision is recorded, keep their current standalone/local-score boundary and do not label them factory-compliant.

## Recommended next engineering sequence

1. Record the product classification for the four standalone games.
2. Define and test a reusable fixed-step clock and explicit state transitions in an isolated module.
3. Add deterministic seeded RNG and reproducible game-state tests.
4. Add schema-versioned high-score persistence while retaining local-only score isolation.
5. Apply the factory vertical-slice order only after the target product is confirmed.
6. Run browser QA for keyboard, touch, pause/resume, restart, collision boundaries, visibility changes, resize, and persistence; record the exact commit and browser version.

## Evidence limits

This report is based on reading `index.html`, `nu-games.js`, `random-games.html`, and the factory baseline. It is not a complete repository-wide code search, does not prove deployment state, and is not a manual QA report. No gameplay readiness claim is made.

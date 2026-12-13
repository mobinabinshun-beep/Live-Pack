# N.U Settings, Accessibility, Avatar, Audio and Creative Workspace Program

Status: Architecture baseline / implementation backlog
Canonical source: mobinabinshun-beep/Live-Pack (main)
Public host: mobinabinshun-beep/mobinabinshun-beep (deployment destination only)
Rule: Do not merge or promote a candidate until machine gates pass and required human acceptance reports are recorded.

## 1. Product outcome
Build a coherent, multilingual, child-safe and disability-inclusive N.U experience. UI controls must invoke working capabilities, not decorative controls. Preserve the modular runtime, calibration budgets, local-first data boundaries and explicit user consent.

## 2. Settings information architecture
Add a persistent main-menu entry named Settings / تنظیمات. It opens a layered settings hub:
1. Launcher — calibration profile, refresh/reset, startup behavior, device-safe quality ceiling and launch preferences. Reuse existing launcher calibration APIs; do not create a competing calibration engine.
2. Identity — player identity, local/private profile, data export/import status, privacy controls and stable identity/build record. Keep private identity separate from any public display card.
3. Audio — master, ambience, music, UI, gameplay, narration and accessibility channels; independent volume/mute, output test, dynamic-range/reduced-stimulation options, supported spatial/pan controls and persistent preferences.
4. Visuals — calibrated presets from minimum/economy through balanced/enhanced/ultra, plus advanced render scale, frame pacing, particles, glow, parallax, texture reconstruction, background layers, contrast and motion. The highest preset is a request, never permission to exceed the measured stable device budget. Include live preview, revert timer and reset.
5. Accessibility — screen-reader semantics, keyboard/controller access, focus visibility, scalable text, reduced motion, high contrast, color-vision modes, non-color status cues, audio description and guided onboarding.
6. Avatar & appearance — modular high-density pixel-art character editor (section 5).
7. Language — global locale selector: English, Chinese, Hindi, Spanish, Portuguese, French, Japanese, Persian and Arabic.

Settings must be navigable by keyboard, touch, controller and assistive technology. Persist locally with versioned, validated preferences and reset/export paths.

## 3. Audio engine and Maya learning track
Create a local-first audio subsystem behind a small stable API. Browser AudioContext must be created/resumed only after a deliberate user gesture. No autoplay, surprise loudness or network audio dependency for core controls. No microphone permission unless a later feature explicitly needs it.

Suggested graph: master gain -> limiter/soft-clip safety stage -> named buses (ambience, music, UI, gameplay, narration, assistive). Each bus has independent gain/mute and a master ceiling. Respect reduced-motion/reduced-stimulation preferences, device calibration and Save-Data. Suspend or lower optional ambience when paused/backgrounded or under resource pressure. Provide silent fallback and handle AudioContext absence/rejection.

Image/visual-to-audio research and implementation:
- Map color to sound with configurable, explainable mappings (hue/pitch class, luminance/register, saturation/timbre, area/duration), stable legend and adjustable range.
- Map shape using contours, region count, orientation, size and motion; use distinct motifs, not arbitrary noise.
- Parse a strict safe SVG subset (viewBox, paths/shapes, fills, transforms) with node/depth/coordinate limits; reject scripts, event attributes, foreignObject, external references and unsafe URLs. Rasterize safely only when required.
- Map scene/atmosphere to layered ambience with selectable density/intensity. Provide pause/stop and short preview.
- Convert pixels/regions into structured note events; preserve timing, scale, tempo and dynamics. Offer deterministic mappings, familiar scales, tempo controls and notation/event export.
- Document pitch, intervals, scales, rhythm, meter, tempo, timbre, harmony, dynamics, orchestration and accessible sonification design.
- Sonification is optional, non-startling, rate-limited, understandable, and tested with blind/low-vision users. It never replaces a screen reader or human description.

Maya capability/training: treat Maya's image-to-audio ability as unverified until a concrete model/tool and reproducible evaluation exist. Maintain a curriculum: image/SVG parsing, color science, geometry, auditory display, music theory, accessible sonification, safety and user testing. Until gates pass, the N.U audio adapter owns deterministic local sonification; do not fabricate model capability.

## 4. Visual quality and calibration
Reuse NUGraphicsCore and launcher calibration as the sole authority for the stable ceiling. Expose selectable presets but clamp every effective setting to the calibrated budget. Do not equate ultra with unlimited resolution. Use progressive reconstruction and bounded work queues; avoid synchronous heavy processing on the main thread. Honor prefers-reduced-motion, Save-Data, low memory/CPU hints and browser capability limits. Any performance diagnostics must be local, disclosed and non-fingerprinting.

## 5. Avatar and wearable editor
Create a layered, high-density pixel-art character builder with deterministic rendering and editable layers:
- Head/face, hair (long through shaved/bald), facial hair, glasses, accessories, body shape, clothing, footwear and optional creature anatomy.
- Human, animal and fantasy hybrid archetypes (including centaur-like forms), inclusive proportions and non-gender-locked choices.
- Shape sliders and presets for body build/height/limb proportions; avoid moral or health judgments about bodies.
- Pixel-art shading, palette, outline and density controls; preserve crisp pixel edges and consistent scale.
- Accessory drawing/import through existing Pixel Art Studio. SVG import must be sanitized, bounded and previewed.
- Attachments use named local coordinate anchors and transform metadata (position, rotation, scale, depth/order, mirror, visibility). Support front/behind layers and pinning stable during rotation. A 3D-like turntable can begin with deterministic 2.5D views; do not promise arbitrary 3D deformation until assets and renderer support it.
- Optional scene/background import from user-created studio artwork or local files, with fit/crop/anchor and privacy controls.
- Save versioned avatar manifests locally; import/export with schema validation, file size limits and no remote upload by default.

## 6. Pixel Art Studio workspace navigation
Replace the crowded right-side flat tool list with horizontal, nested, progressive-disclosure tool drawers: category -> tool family -> tool. Keep the canvas central; preserve quick-access/favorites, keyboard shortcuts, touch targets and a clear breadcrumb/back path. On narrow screens, drawers become horizontally scrollable category strips with accessible labels. Never hide essential tools behind hover-only behavior.

Audit all user-facing strings in Pixel Art Studio. Remove accidental mixed-language UI. Route every label, tooltip, announcement, error and accessible name through one locale dictionary. Default English. Persian appears only when Persian is selected; apply RTL at document/region level rather than mixing translated strings into English UI.

## 7. Wallet productivity tools
Add separate Wallet tools without changing asset/transaction semantics:
- Abacus: tactile/visual small-number bead operations with keyboard and screen-reader equivalent.
- Calculator: accurate decimal arithmetic, keyboard support, clear history and explicit rounding rules.
- Notebook: local notes and simple account/calculation records with timestamps, editable titles and export/delete.
- Allow explicit selection of Bag/Inventory/Wallet values into a calculation or note; never silently alter balances. Clearly distinguish game currencies from real-world arithmetic. Tools remain useful offline.

## 8. Global localization
Implement one locale registry for English (default), Chinese, Hindi, Spanish, Portuguese, French, Japanese, Persian and Arabic. Provide a home-page language picker with text names plus flags as supplementary cues (never flags alone). Use BCP 47 locale tags, Intl formatting, plural rules and proper RTL for Persian/Arabic. Production copy needs review, especially safety, privacy and accessibility instructions. Missing translations fall back to English and are detectable in tests.

## 9. Accessibility research and acceptance
Create an accessibility evidence folder with source inventory, standards mapping and test scripts. Cover blind, low-vision, color-vision deficiency, deaf/hard-of-hearing, motor, cognitive and sensory needs. Target WCAG 2.2 AA where applicable, plus screen-reader/browser combinations and platform-specific guidance. Include:
- No information conveyed by color alone.
- Contrast and text resizing.
- Keyboard-only and switch/controller navigation.
- Semantic headings, landmarks, labels, restrained live regions and focus restoration.
- Reduced motion and sensory-safe sound.
- Alt text and structured descriptions for images/SVG.
- Sonification controls with textual equivalents.
- Blind/low-vision participant tasks and human review where possible.
Record actual sources and dates; do not claim a prior document exists if it cannot be located.

## 10. Wallet-safe and privacy boundaries
Avatar, sound, settings, notebook and imported assets are local by default. Validate file types by content where possible, enforce size/dimension/path limits, sanitize SVG, avoid eval/inline script, and never inject imported markup into the DOM. No user image, voice, notes or avatar is uploaded without explicit future opt-in and clear disclosure. Do not request microphone/camera permissions for these features.

## 11. Delivery stages and gates
Stage 0 — Baseline and contract: inventory canonical files, workflows, locked areas, accessibility references, existing runtime APIs and tests. Preserve public-host/Live-Pack deployment boundary.
Stage 1 — Settings shell + localization: global menu entry, layered settings navigation, language picker, locale registry, unified Pixel Art Studio strings, keyboard/RTL checks.
Stage 2 — Audio + sonification: audio buses, user-gesture activation, channel controls, color/shape/SVG/scene sonification, music event export and Maya evaluation curriculum.
Stage 3 — Visual profiles: connect visual controls to calibrated graphics budget; verify clamping and safe fallback.
Stage 4 — Avatar + accessories: layered pixel-art character renderer, SVG accessory import/sanitize, anchors/depth/rotation, backgrounds and local manifest.
Stage 5 — Wallet tools + drawer redesign: abacus, calculator, notebook and hierarchical horizontal tool drawers.
Stage 6 — Accessibility validation: audit/remediation, screen-reader/keyboard/mobile checks, low-vision/color-vision modes, blind-user task review.

For every stage:
1. Line 1 — source audit: identify source files, invariants, dependencies and rollback.
2. Line 2 — implementation: isolated modules, feature flags where needed, no unrelated edits.
3. Line 3 — validation: unit/contract tests, browser smoke tests, performance/resource checks, security checks, then human acceptance report.
4. Do not mark complete when any gate is missing. Machine tests cannot substitute for human testing; human testing cannot substitute for automated regression.
5. Keep changes in candidate branches/PRs. No merge, production promotion or completion claim without required approvals.

## 12. Initial acceptance checklist
- [ ] Settings appears in the main menu and every panel is reachable without a pointer.
- [ ] English is default; all nine requested locales switch the entire interface consistently.
- [ ] Pixel Art Studio contains no stray Persian text while English is selected.
- [ ] Audio is silent until user activation; independent buses and master mute work.
- [ ] Sonification previews are deterministic, stoppable and have text explanations.
- [ ] SVG importer rejects active content and external references.
- [ ] Visual presets never exceed calibrated ceiling; economy mode remains usable.
- [ ] Avatar layers, anchors, front/behind depth and rotation preserve attachment placement.
- [ ] Wallet abacus/calculator/notebook never mutate wallet balances.
- [ ] Reduced motion, keyboard navigation, focus order, screen-reader labels and color-independent cues pass.
- [ ] Machine regression suite passes on supported viewport classes.
- [ ] Human QA reports include blind/low-vision and other relevant participant findings; unresolved issues remain open.

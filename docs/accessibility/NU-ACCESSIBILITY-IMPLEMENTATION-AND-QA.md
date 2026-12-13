# N.U Accessibility implementation and human QA guide

## Current implemented foundations

- Main-world settings include a persistent locale selector for English (default), Chinese, Hindi, Spanish, Portuguese, French, Japanese, Persian and Arabic. Settings navigation, key controls, accessibility preferences, wallet-tool labels, audio-mixer labels, visual-quality choices and the home language label have localized copy in all nine locales.
- Persian and Arabic set document direction to RTL. The language picker always displays a language name; a flag is only an additional cue. Playwright smoke coverage switches through all nine locales, checks translated Settings and accessibility labels, verifies reversible language switching and checks LTR/RTL direction.
- Reduced-motion, high-contrast and large-text preferences are stored locally and applied in the main world and Pixel Art Studio.
- Pixel Art Studio exposes an opt-in artwork-to-tone action. It is user-triggered, bounded to 96 sampled notes, routed through the assistive bus and stopped on request; artwork is not uploaded.
- The shared audio graph has master gain, a compressor limiter and named ambience, music, UI, gameplay, narration and assistive buses. Bubble Hunt, Mana Collector and Chaos Attack have low-volume, opt-in sound cues with text captions.
- The pixel avatar workshop supports keyboard-operated SVG accessory drawing, anchors, front/behind depth, rotation, local export and bounded local background import. Voice profile controls provide a safe tone preview, not generated speech.
- Studio provides an accessible plain-language image report and English-only default UI; its nested tool drawers are keyboard-operable.
- Graphics analysis can produce a plain-language report containing dimensions, painted/transparent pixel counts, palette, connected regions and largest-region bounds.
- Wallet tools are read-only except for their own local notebook. Scratch abacus and calculator never call Wallet mutation functions.

## Requirements before accessibility sign-off

### Blind and screen-reader users
- Every control must have a persistent accessible name; icon-only controls need aria-label.
- Preserve keyboard operation, visible focus, logical tab order, dialog focus containment and Escape-to-close. The avatar SVG drawing surface supports arrow-key movement and Enter to start/finish a stroke.
- Announce import, export, analysis, playback start/stop and errors through concise live regions.
- Provide a text equivalent for each visual-only state and each sound-only state.
- Ensure artwork reports can be navigated by headings and lists; never communicate meaning through color or tone alone.
- Verify the game field can be operated without pointer input and that dynamic updates do not repeatedly interrupt speech.

### Low vision
- Support browser zoom to 200% without loss of essential controls or horizontal page scrolling.
- Maintain strong text/background contrast and visible focus indicators.
- Avoid relying on fine pixel detail for essential instructions.
- Ensure zoom, crop and resize actions are distinguishable and reversible.

### Color-vision differences
- Never encode status or tool state using hue alone; pair color with text, shape, pattern or icon.
- Provide a color-name/hex readout for selected and sampled colors. Current implementation still needs dedicated color-vision simulation and human validation.
- Test common red/green, blue/yellow and monochromacy simulations.

### Audio safety and access
- Never autoplay.
- Provide an always-visible stop control during playback.
- Keep a conservative volume ceiling; provide mute and separate narration/assistive controls.
- Captions or text equivalents must exist for all meaningful sound cues.
- Test with headphones and speakers at safe, comfortable levels; do not ask children to test high-volume output.

## Manual test matrix

| Persona / setup | Test | Expected evidence |
|---|---|---|
| Keyboard-only | Open Settings, change tabs, operate controls, close dialog | No pointer required; focus remains visible and predictable |
| Screen reader | Navigate Settings and Studio | Names, roles, values and live announcements are understandable |
| Blind participant | Import and analyze an image; use text report and sonification | Image structure is available without sight; tone output is optional and stoppable |
| Low-vision participant | Zoom to 200%, high contrast, resize viewport | No essential content clipped or hidden |
| Color-vision simulation | Inspect palette, status, selection and game HUD | Meaning remains available without hue recognition |
| Child user | Start/stop sonification and adjust volume | No autoplay, no surprise loudness, obvious stop/mute |
| Wallet safety | Use abacus/calculator/notebook while watching balances | Wallet balances and transaction list remain unchanged |

## Evidence record template

For every human session, record: date, build SHA, browser/device, assistive technology, participant role (anonymous), task, outcome, barriers, severity, reproduction steps, fix commit and retest result. Obtain informed consent; do not collect names or sensitive personal details.

## Not yet certified

The current code, Node tests and Playwright browser smoke do not establish WCAG conformance or usability for blind/low-vision users. Human sessions with blind, low-vision and color-vision participants, plus independent keyboard/screen-reader review, remain release gates. Full localization is still incomplete: the Settings surfaces listed above are translated, but home-page publications, game HUDs and messages, player profile, launcher and all Pixel Art Studio strings have not yet been fully translated.

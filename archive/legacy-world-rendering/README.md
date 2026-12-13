# Legacy world rendering archive

Status: quarantined from the active N.U world page by the SVG-only runtime change.

- `nu-dynamic-layers.js`: atmospheric canvas compositor; no longer loaded by `index.html`.
- `nu-pixel-world.js`: procedural pixel city, weather and day/night cycle; no longer loaded by `index.html`.
- Raster scene `assets/nu-celestial-city.png`: retained as historical source material, not the active world background.
- Legacy `.sky`, `#world-canvas`, `#pixel-world`, `.horizon`, and `#nu-dynamic-layers` CSS selectors remain in the shared stylesheet for historical traceability but are force-hidden by the final SVG-only policy block.

Active background: `assets/nu-world-background.svg`, loaded by `nu-background-engine.js`.

This archive does not delete source assets. The game canvas and game rendering are separate from the world-background layers and remain active.

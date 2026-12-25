# Inside Heliofen

The board has one source of truth. A move, a preview and a replay all start from the same axial hex coordinates. The simulation has no dependency on Three.js, CSS, the clock or browser storage.

## One day in the garden

1. [Atlas](src/atlas.ts) owns the six directions, map data, seeded generator and weather. An axial pair `(q, r)` maps to `(√3 × (q + r / 2), 1.5 × r)` in the XZ plane. Keys are signed integer pairs separated by a comma.
2. [Garden](src/garden.ts) uses `refuse` to check whether a proposed action is legal. `act` returns a new board after a legal action. A rejected action returns the same reference. The interface can use a temporary result to show the cost and consequences of a placement.
3. `project(state, day)` floods spring water through the canal graph and marks all six neighbours of each connected channel. Rain changes wetness independently. A second pass walks every shadow in the direction opposite the sun. The lengths depend on building height and mist.
4. A queue starts with every lens that receives direct sunlight. Each ray can illuminate crops, power another lens, or terminate at an obstacle. Each lens enters the queue at most once, so two lenses pointing at each other cannot cause a loop. A ray overrides shade.
5. Only after those passes are complete can a sunbud, hive, beacon or lodge be evaluated. A harvest applies the totals, latches newly awakened beacons, and either ends the island or records the scene and advances the calendar.

Each day grants two light and two seeds before building income. Light and seeds are capped at 999. Stars are calculated from the integer ceiling of the threshold for each tier. Eight kinds of persistent gift change yields during a season.

[Planning](src/planning.ts) searches backwards from a selected beacon to the canal network. It also tries shadow sources and oriented lenses on copies of the board. Hints are local suggestions. They do not replace player decisions about money, scoring or the cost of a detour.

## State and time-lapse

[Journal](src/journal.ts) owns the active board plus a bounded undo stack of 96 snapshots. Redo is discarded when the player branches. The current state, preferences and best results are saved under `heliofen.atlas.v1`. Only a single garden is exported in a `heliofen-1` file. Import reconstructs the island from its identifier before applying saved fields.

[Album](src/album.ts) stores a day number, vitality and two base-36 digits for each hex in canonical row order. A code describes a beacon flag or a building type, level and heading. At most 30 past harvests are retained. The last scene is the current board. Scrubbing restores scenery for display without adding an undo step. The album does not store a playable economy for each historical day.

Stable map identifiers, tile order and the order of `types` are part of the save format. Version the format and supply a migration before changing them.

## How an island is drawn

- [Clay](src/clay.ts) transforms cached primitive geometry into indexed batches with vertex colours. It transforms normals with an inverse transpose. [Buildings](src/buildings.ts) and [flora](src/flora.ts) use these batches for individual props and keep moving parts separate.
- [Island](src/island.ts) builds rock, soil, turf and edge vegetation. Each junction of the canal network is a radial union of a pool and its rectangular outlets. Two triangle fans trace the bank and water outlines, so a junction has no crossbars.
- [Stage](src/stage.ts) reuses unchanged tiles. A separate cache key covers connected water and the ray endpoints. The light and water overlays are generated from the simulation. Shadow maps update when the scene changes. On the standard setting the renderer can reduce pixel density on slow devices.
- [Labels](src/labels.ts) projects clickable beacon badges around the island. If a tower would cover another hex centre, the label searches the perimeter for a clear spot. [Sky](src/sky.ts) draws cloud banks, drifting islands, an airship, pollen and weather.
- [Main](src/main.ts) routes keyboard, pointer and touch events. Picking intersects a plane, then rounds the axial coordinate in cube space. The photo command renders again before reading the canvas, keeping controls outside the saved image.

## Close views, weather and sound

- [Village](src/village.ts) builds curved roof tiles, timber frames, shutters, vanes and moving mill parts. [Water](src/water.ts) uses the game clock and the selected day's weather for surface movement and rain rings. Cloud tints are baked into the cloud geometry, with weather applied to the whole bank.
- The [stage](src/stage.ts) chooses tiles on the ground plane during play. In the album it can intersect each model directly, so tapping the top of a windmill frames its own hex. Focus stays in axial coordinates while the day changes and does not enter the journal.
- [Action feedback](src/flourish.ts) uses a reusable buffer for at most 208 droplets or sparks. A legal move resets the burst. Undo, photos and reduced motion clear it. The island still shows the underlying change when motion is reduced.
- [Sound](src/audio.ts) uses the same projected weather as the scene. A new object is panned relative to the viewer. Only successful actions trigger construction and harvest sounds. The [mixer](src/mixer.ts) primes short cues on the first gesture, decodes longer tracks on demand and suspends on page hide. Its separate `heliofen.mix.1` and `heliofen.mix.1.track` keys are independent of garden exports.

## Designing an island

Add a chart to [the atlas](src/atlas.ts) with a stable identifier, a name in both languages, radius, theme, seed, season length and target. The origin already has a spring. Declare other wells, missing cells, rocks and beacons on distinct coordinates within the radius. Give the weather cycle at least one entry. Keep a clear approach to each beacon and unlock the lens before asking for a Prism.

The campaign uses consecutive numbers for navigation. If adding a tenth island, also extend score ID validation in the journal and update the atlas totals and layout in the views. Keep earlier campaigns in their original order because the daily generator rotates a subset of them.

The open garden generator spaces the beacons around a hexagonal perimeter. It tries eroding the coastline and adding crags one cell at a time. Flood fill rejects a change that disconnects usable land or leaves a beacon fewer than two approaches. A small cache retains the last 24 generated charts.

## Regression checks

Run `npm run verify` with Node.js 22.18+.

- [Garden tests](test/garden.test.mjs) replay [recorded moves](test/solutions.json) on all nine islands and one daily challenge, verifying legality, immutability and three stars. They also cover the economy, water, shadows, lens cycles, malformed imports, the time-lapse and hundreds of generated gardens.
- In a fixture, an array is a building index, hex key and direction. A dot is a harvest. Strings beginning with `g` or `t` followed by a coordinate upgrade or turn a building. Other strings select a gift. Add a legal playthrough and its score when changing a map.
- [Label tests](test/labels.test.mjs) project the nine starting boards at 36 angles in three viewport layouts. Each checks that a pin leaves the other hex centres clear.
- For visual checks, open the local development build, use the light layer at Glasshouse, rotate Heart of Summer in portrait view and scrub an exported garden after importing it into a clean profile.

The release build in [scripts/build.mjs](scripts/build.mjs) embeds the JavaScript, CSS, fonts, music, effects, favicon and licence notices in one file. There are no network requests for game assets during play.

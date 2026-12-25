# Heliofen · 苔光群岛

**[Play in your browser](https://yy11lucky.github.io/heliofen/) · [Download the offline edition](https://github.com/Yy11lucky/heliofen/releases/latest) · [中文说明](README.zh-CN.md)**

![The floating gardens of Heliofen, in the game](media/heliofen.png)

A windmill earns sunlight today. Tomorrow its shadow may ruin an entire flower bed, or wake a beacon you have spent three days trying to reach.

Heliofen is a solo, turn-based garden strategy game. The sun moves one sixth of a turn at every harvest. Carve channels into a floating island, grow orchards for shade and bounce light between lenses. To bring an island back to life, meet its vitality target and wake every beacon before the season ends.

| | |
| --- | --- |
| ![An irrigated garden at Glasshouse](media/glasshouse.png) | ![Sunlight layer showing shadows under the trees](media/sunlight.png) |
| **Shape the island.** Connected canals water all six neighbouring hexes. | **Plan the next harvest.** Check sunlight and rainfall up to two days ahead. |

## Music and weather

Tap the speaker or start a garden to hear the [original score](assets/sound/README.md). *Sunseed* plays above the clouds. The flute and piano of *Letter on the Water* follow the brighter gardens. *Lantern Orchard* comes in over the snowy and twilight islands.

The sound of a canal or a new building follows its position on screen. Preview tomorrow's weather to hear the wind rise or rain settle in. **Settings → Audio** has separate volume controls for music, effects and ambience. Select the track name to pin a song, or cycle back to **Auto**. **M** toggles mute.

## Try the first island

1. Choose **Start a garden → Preview a canal → Build**. Tap the gold beacon to check the water route.
2. Choose **Sunbud** and place it on a wet, sunny hex. A second tap or the Build button commits the preview.
3. **Harvest** ends the day. A new beacon pays 12 vitality, then 2 at each later harvest. It stays awake even if the light moves.
4. Spend two actions each day, three every fourth day. Choose a gift on days 4, 8 and 12 if the season lasts that long. Build, upgrade or remove for one action each. Turn a lens for free.

All three beacon types need permanent water. **Dawn** needs sunlight or a beam, **Dusk** needs shade, and **Prism** needs a beam. Rain waters plants for one day. Mist lengthens every shadow. A lens in sunshine can power another lens in the shade.

## Pick an island

- **Atlas** contains nine handcrafted islands with seasons of 8 to 16 days. Each has its own save. Wake every beacon and reach 100%, 120% or 145% of the vitality target to earn one, two or three stars.
- **Daily** gives everyone the same 12-day challenge for a UTC date. Aim for 300 vitality. Records stay on the device.
- **Open garden** gives you all eight buildings and unlimited days. Type a seed of up to nine digits, preview the coastline and share the number to start from the same layout and weather.

![The six beacons of Heart of Summer and the mirror inspector](media/summer.png)

## What to build

| Building | A reason to place it |
| --- | --- |
| Canal | Extend a spring. An isolated canal stays dry. |
| Sunbud | Turn wet sunlight into three vitality and two light at level one. |
| Orchard | Stock up on seeds and cast a two-hex shadow. |
| Morels | Make five vitality and a seed in damp shade. |
| Apiary | Gather pollen from neighbouring sunlit sunbuds. |
| Mill | Keep four sides clear of tall neighbours for more output. |
| Lens | Aim a beam three hexes away, four after an upgrade. Crags, trees and mills stop it. |
| Lodge | Surround it with three or more different building types. |

## Controls and memories

Click or tap a hex to inspect it. Drag to orbit, then scroll or use **+ / −** to zoom. Swipe the building tray on a small screen. The compass resets your view.

| Keyboard | Action |
| --- | --- |
| 1–8, Enter | Select a building and confirm its placement |
| Q / E, R | Orbit, rotate the selected lens |
| Space, Esc | Harvest, dismiss a preview or open settings |
| Z / Y | Undo or redo a move in this session |
| Shift + click | Build directly on an empty hex |

Open the camera to play a time-lapse, drag the day slider or save a clean PNG of a favourite view. The camera keeps each campaign harvest and the last 30 past harvests of longer gardens. Replaying a day leaves the game untouched.

For a close-up, tap a tile in the album or use **Close-up** to focus on your last selection. Drag horizontally to rotate or vertically to tilt. Zoom with **+ / −** or the mouse wheel. The camera stays on the same tile as the seasons pass. **F** switches back to an overview.

![The mill and canal in a close-up from the album](media/closeup.png)

The browser stores the current garden for each island. To move one, use **Settings → Export**, then **Import a garden** on the title screen. Keep the JSON file before clearing browser data or moving between the online and offline editions. No account, external game server or analytics are needed.

## Run from source

Use Node.js 22.18+ and npm. The browser needs WebGL 2 and hardware acceleration.

```sh
npm ci
npm run dev
# open http://127.0.0.1:4184
npm run verify
```

`verify` checks the TypeScript, tests the simulation, layout, models and audio, then bundles the game, recordings and fonts into one `dist/index.html`. You can double-click that file offline. The release ZIP includes it along with the licence notices.

See the [engineering notes](DESIGN.md) for the simulation, renderer, map format and test scenarios.

## Credits and licence

The rules, levels, 3D models, interface and illustrations were created for Heliofen with AI-assisted development. [Music and effects](assets/sound/) were generated with OpenAI Sound and edited for this game. All screenshots come from the running game. The project uses the [MIT licence](LICENSE). [Three.js](licenses/three.txt) is MIT licensed. [Fraunces](licenses/fraunces.txt) and [Nunito](licenses/nunito.txt) use the SIL Open Font License. English and Simplified Chinese are included.

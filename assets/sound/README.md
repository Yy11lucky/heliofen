# Heliofen · Original soundtrack

The music, weather beds and action sounds were generated with OpenAI Sound for Heliofen. They were cut, level-matched and, for repeating sounds, crossfaded into loops. The recordings in this folder ship under the [project licence](../../LICENSE).

## Music

| Track | Length | When Auto is selected |
| --- | ---: | --- |
| [Sunseed · 晴日种子](sunseed.mp3) | 0:41 | Title and atlas |
| [Letter on the Water · 水上来信](water-letter.mp3) | 1:28 | Meadow, apricot and coastal gardens |
| [Lantern Orchard · 灯影果园](lantern-orchard.mp3) | 1:32 | Dusk and snow gardens |

Use the title in **Settings → Audio** to cycle through the three tracks and back to Auto. A pinned track stays in place when the weather or the active island changes.

## Garden mix

| Layer | Assets | Behaviour |
| --- | --- | --- |
| Weather | `leaves`, `drizzle` | Wind changes the breeze. Mist carries faint rain. Showers bring the rain forward. The forecast and album follow the displayed day. |
| Construction | `soil`, `joinery`, `canal` | Planting, timber and water each have their own material cue. |
| Selection | `drop`, `tap`, `crystal` | Springs, ground, the lens and the camera |
| Rewards | `glint`, `bloom` | Growing, gifts, harvest and waking beacons |

Construction sounds are panned in camera space, so they follow the chosen tile as you rotate. See [audio.ts](../../src/audio.ts) and [levels.ts](../../src/levels.ts) for the mapping. All 13 MP3 files are embedded in the offline HTML.

## 中文

这套配乐、风雨声和交互音效由 OpenAI Sound 为《苔光群岛》生成，再剪辑、平衡响度并处理循环衔接。点击设置里的曲名，可固定其中一首，继续点选即可恢复随场景播放。按 **M** 静音或取消静音。录音随项目按 [MIT 许可证](../../LICENSE) 提供。

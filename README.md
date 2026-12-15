# The Wizards of Bass Mountain — New Begginings

A pixel-art mini game inspired by four screenshots I loved (the originals aren't
bundled here for copyright reasons). Zero dependencies, pure HTML5 canvas —
just open **`index.html`** in a browser (works from `file://`).

## Game flow

**Title → Platformer → DJ minigame → Owl boss fight → Victory**

| Scene | What you do |
|---|---|
| Title | Press Enter to begin the journey |
| Platformer | Run/jump across the night-city rooftops, magic-fly with held jump, stomp or shoot the rats, collect music notes, reach the portal |
| DJ minigame | Top-down forest clearing: dance on the beat at the bear's booth, hit J/Space/Z/X on the beat for PERFECT/GOOD, open the chest (+50), fill the groove bar to finish the set |
| Boss fight | Dodge the owl's note volleys, slam shockwaves and note rain; jump and shoot note bolts back; fox & rabbit lend helper sparks |
| Victory | The end screen with your note total |

## Controls

**Keyboard**

- **Move**: Arrow keys or WASD
- **Jump** (platformer & boss): Space / W / Up — *hold in mid-air to magic-fly*
- **Shoot note bolts**: X (or J) — platformer & boss; also stomp rats from above
- **Hit the beat / interact**: J / Space (DJ scene); J or E near the chest
- **Confirm / menu**: Enter or Space
- **Mute music**: M

**Gamepad** (any standard controller; press a button once to connect)

- **D-pad / left stick**: move
- **A**: jump / confirm / hit beats
- **B** or **X**: shoot / interact
- **Start**: confirm, **Select**: mute

**Level tips**: pink bounce pads launch you to bonus note arcs; flag checkpoints save your respawn point; the pink bar up top shows progress to the portal.

Notes and hearts carry across scenes (shared HUD counters).

## Development extras

- **Debug scene jumps**: press **1–5** (title, platformer, dj, boss, victory).
- Deterministic frame rendering is built in: append `?scene=<name>&shot=<frames>` to the URL.

## Code layout

```
index.html          script tags, canvas
js/core.js          loop, input, scene manager, fades, shot mode
js/palette.js       colors sampled from the reference art
js/font.js          5x7 bitmap font with outline
js/art.js           raster helpers (disc/ellipse/poly/thickLine/dither/halo/outline)
js/chars.js         part-based character builders (cached canvases)
js/audio.js         WebAudio chiptune tracks + SFX
js/scenes/*.js      title, platformer, dj, boss, victory
```
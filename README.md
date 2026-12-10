# Charlotte Man — Queen City Showdown

A browser platformer set on a game-day night in uptown Charlotte.

**▶ Play: https://davshe06.github.io/CharlotteMan/**

Game day in the Queen City, and the big screen has gone rogue. Rival blockers, a referee
with a grudge and a blimp cam are loose on Tryon Street. Tackle them, drain the buckets,
bank the crowns, take down Jumbotron Max and reach the Crown before the clock runs out.

## How it plays

Dying does not rewind the level. You restart at the nearest safe ground to where you fell,
with three seconds of invulnerability. The world keeps its state: enemies you tackled stay
down, crates you opened stay open, and damage dealt to the boss sticks. Bucket and crown
totals carry over. You get three timeouts, and can hold up to five.

Head-butt an equipment crate and a quarter of the time it releases a **flaming basketball**,
a quarter of the time a **spare timeout**, and otherwise it may hand you a **helmet** — a
one-hit guard that also saves you from the field sprinklers.

### ON FIRE

Roughly one in four crates releases a **flaming basketball**. It pops out, lands, and rolls
along the ground, turning at walls but not at ledges — so take too long and you can watch it
roll into a gap and lose it.

Catch it and Charlotte Man is **on fire for 30 seconds**: he burns, and any enemy he touches
is tackled on contact without having to be stomped. The flames gutter over the last three
seconds as a warning.

It does not make him immortal. Sprinklers and open gaps still end a run, and Jumbotron Max
and its t-shirt cannon will knock the fire straight out of him.

## The score

Both themes are generated at runtime — there are no audio files. There is a driving stadium
anthem in D, and a faster, more chromatic theme that takes over when Jumbotron Max drops in.

## Controls

| | |
|---|---|
| `A` / `D` or `←` / `→` | move |
| `Space`, `W` or `↑` | jump |
| `Shift` | sprint |
| `P` | pause |
| `M` | music on/off |
| `Enter` | start / restart |

On a touchscreen, pads fade in at the corners of the play area: move on the left, jump and
sprint on the right. Three timeouts, a 300-second clock, and checkpoint respawns as above.

## Running it locally

ES modules need a real HTTP origin — opening `index.html` from the filesystem will not work.

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

## Layout

| file | what it holds |
|---|---|
| `index.html` | page shell, HUD, overlays, the title-screen portrait |
| `styles.css` | design tokens and page chrome |
| `src/main.js` | bootstrap, game loop, screen state machine |
| `src/engine.js` | tile collision, camera, fixed-timestep loop |
| `src/entities.js` | player physics, enemies, pickups, the boss |
| `src/level.js` | palette, constants and level data |
| `src/render.js` | skyline, tiles, the trophy, the hero |
| `src/sprites.js` | enemy, pickup and boss art |
| `src/powerup.js` | the flaming basketball and the charge it grants |
| `src/music.js` | the generated score |
| `src/audio.js` | sound effects and the master volume bus |
| `src/touch.js` | on-screen controls for touch devices |
| `src/storage.js` | personal bests, mute and volume, in `localStorage` |

No framework, no build step, no dependencies. Static files, served as-is.

---

Thank you for an amazing 2026!

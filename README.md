# Charlotte Man — Queen City Showdown

A browser platformer set on a game-day night in uptown Charlotte.

**▶ Play: https://davshe06.github.io/CharlotteMan/**

![Charlotte Man running the route uptown, with refs on the turf, the light rail viaduct
behind him and the skyline beyond.](assets/screenshot.png)

Game day in the Queen City, and the big screen has gone rogue. Whistle-happy referees have
the run of Tryon Street and there are hornets in the air over the light rail. Tackle them,
throw a pass, slam one home, bank the crowns, take down Jumbotron Max and reach the Crown
before the clock runs out.

The route runs 300 tiles through four districts — the turf, Tryon Street, the Speedway and
the Hive — before the showdown. The status bar names the district you are standing in.

## How it plays

Dying does not rewind the level. You restart at the nearest safe ground to where you fell,
with three seconds of invulnerability. The world keeps its state: enemies you tackled stay
down, crates you opened stay open, and damage dealt to the boss sticks. Bucket and crown
totals carry over. You get three timeouts, and can hold up to five.

Head-butt an equipment crate and a quarter of the time it releases a **craft beer**, a
quarter of the time a **spare timeout**, a quarter of the time **two more passes**, and
otherwise it may hand you a **helmet** — a one-hit guard that also saves you from the field
sprinklers.

### HOPPED UP

Roughly one in four crates releases a **craft beer**. It pops out, lands, and rolls along the
ground, turning at walls but not at ledges — so take too long and you can watch it roll into
a gap and lose it.

Catch it and Charlotte Man is **hopped up for 30 seconds**: he runs in a head of foam, and
any enemy he touches is tackled on contact without having to be stomped. The foam goes flat
over the last three seconds as a warning.

It does not make him immortal. Sprinklers and open gaps still end a run, and Jumbotron Max
and its t-shirt cannon will knock it straight out of him.

## The score

Both themes are generated at runtime — there are no audio files. The style is bluegrass
played by a chiptune band: an upright bass walking boom-chuck on beats one and three, a
mandolin chop on the backbeat, a banjo roll arpeggiating under every off-sixteenth, and a
fiddle lead that drops into double stops on the downbeats. The level theme is a fiddle tune
in G over I-IV-V; Jumbotron Max gets a faster E-minor breakdown. The drum kit is the part
that is not bluegrass at all — it is there to keep this a video game.

## Controls

| | |
|---|---|
| `A` / `D` or `←` / `→` | move |
| `Space`, `W` or `↑` | jump |
| `Shift` | sprint |
| `F` | throw a pass |
| `S` or `↓` | slam dunk (airborne only) |
| `P` | pause |
| `M` | music on/off |
| `Enter` | start / restart |

On a touchscreen, pads fade in at the corners of the play area: move and sprint on the left,
throw, jump and dunk on the right. Three timeouts, a 300-second clock, and checkpoint
respawns as above.

## The two ways to hit something

A stomp is still free and still the bread and butter. The other two cost you something.

**The pass.** `F` throws a football that arcs, bounces once and dies on a wall. It kills a
ref or a hornet outright and takes a point off Jumbotron Max, which makes the bag the one
genuinely ranged answer to the boss. You start with three and crates restock you two at a
time, so it is a resource, not a weapon — the HUD counts what is left.

**The dunk.** `S` in mid-air cancels the jump and sends Charlotte Man straight down, hard.
You cannot steer out of it once it starts. He kills anything he lands on, and the landing
puts out a shockwave that clears every ref standing on the same ground within about two
tiles. Hornets fly above it. Committing to a slam over a gap is how you die, which is the
point: it is a decision, not a free hit.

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
| `src/powerup.js` | the craft beer and the charge it grants |
| `src/music.js` | the generated score |
| `src/audio.js` | sound effects and the master volume bus |
| `src/touch.js` | on-screen controls for touch devices |
| `src/storage.js` | personal bests, mute and volume, in `localStorage` |

No framework, no build step, no dependencies. Static files, served as-is.

---

Thank you for an amazing 2026!

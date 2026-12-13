# Snowville

A small 3D game where your pointer is the sun. Melt the snow off a randomly generated pillar town and watch it come back to life.

**Play it at https://games.ajerbi.com/snowville/Snowville.html**

![A finished level in the Frost theme: lit windows, chimney smoke and white birds flying off in a V](screenshots/frost.jpg)

## How to play

Move the pointer over the snow to melt it. Tap cars, trees and the pool, and drag the sky to turn the island. Melt at least 95% of the snow to finish a level. The six sun stones buried under the snow are optional: each one you find gives the sun a new power.

| Frozen | Melting |
|---|---|
| ![A frozen level at the start](screenshots/frozen.jpg) | ![The first patches of snow melting](screenshots/melting.jpg) |

## The town comes alive as it thaws

Each level is a rocky spire on a pillar, with towers joined by raised walkways, domes, arches, waterfalls, pine trees, a koi pool and a ring road. Everything wakes up once the snow on it is gone:

- Chimneys on flat and walled roofs start to smoke, and the smoke drifts with the wind.
- Flags start flapping.
- A little figure walks each walkway once both of its ends are clear, pausing at each end.
- Cars, buses and delivery vans drive the ring road, waterfalls flow, and koi swim and leap when you tap the water.

![A mostly thawed level with smoke, flags and walkers](screenshots/thaw.jpg)

## Sun stones and their powers

Stones show through the snow as you melt near them; tap one to collect it. Powers build on each other in the order you collect the stones, and each stone has its own colour. The colour shows on the stone, on its marker at the top and in the notification bar.

| # | Stone | Power |
|---|---|---|
| 1 | Ember | Melting speed +40% |
| 2 | Halo | Sun radius +35% |
| 3 | Echo | A second sun melts the opposite side of the island |
| 4 | Spring | Trees melt the snow around them |
| 5 | Tide | Waterfalls and streams melt the snow around them |
| 6 | Dawn | A wave of warmth spreads out across the island |

![The Halo stone notification with the count of stones collected](screenshots/stone.jpg)

## Sunburst

The round button in the bottom corner charges as you melt. When it reads Ready, press it to send a ring of warmth out from where you last melted.

## Spring finale

At 95% the last snow fades and spring arrives. Every window and door lights up and the light dims to a soft dusk. The white birds on the roofs lift off, gather into a V and fly off screen. Then the game takes a photo of the level for the gallery, and the "Done!" bar rises from the bottom with Re-Freeze and Next level.

| Spring finale | Done |
|---|---|
| ![Windows lit and birds forming a V](screenshots/finale.jpg) | ![The Done bar at the bottom of the screen](screenshots/win.jpg) |

## Notification bars

All messages rise from the bottom in one frosted style. They include the win bar, "A sun stone is showing" and "The pool is still frozen". Each has a small picture on the left: a sun stone in its own colour, or a koi frozen in a block of ice.

## Levels and settings

- **Seeds:** every level comes from a seed, and the same seed always builds the same town. Type one in settings or share the `#s` link.
- **Themes:** palettes from Lotus pond to Frost, plus background colours or your own colour.
- **Elements:** a checklist to turn parts of the town on or off, from towers and arches to cars, fish, the moon and stars.
- **Gallery:** your last 30 unfrozen levels with their photos and times. Open one to revisit it fully thawed.
- **Retro:** a pixelated PS1-style look with wobbly vertices and dithered colour.
- **Sound:** a soft melody that plays only while snow is melting, plus water, birds, engines and splashes.

![Retro mode](screenshots/retro.jpg)

### Keyboard

| Key | Action |
|---|---|
| Space or N | New level |
| R | Re-freeze the level |
| Q / E or ← / → | Turn the island |
| P | Retro look |
| M | Sound on or off |
| B | Next background |

## How it's built

One HTML file with no build step: three.js r128 from cdnjs, and Web Audio for every sound. The snow is a 128 × 128 height map kept in a texture. A shader draws a puffed "snow shell" over every surface and hides it wherever the map has melted, so anything you melt shows the town underneath.

# The Void

![The knight resting by a campfire in a sunlit mountain meadow after the final battle](screenshots/meadow.jpg)

An isometric action dungeon crawler that runs in the browser. You guide a red-haired knight down through twelve depths of a ruined void-ship. Each depth is a procedurally generated level with its own theme, monsters and a guardian boss. The final depth holds the last guardian, THE VOIDLIGHT. Defeat it to escape through a portal into a sunlit meadow and rest at last.

**Play it at https://games.ajerbi.com/the-void/**

The whole game is one self-contained `index.html`, with no assets, libraries or server. Everything is drawn in code: the 3D models, textures, lighting, music and sound effects, on a small custom WebGL engine.

## Based on Voidlight

This game is built on **[Voidlight](https://github.com/kevintngo/voidlight) by [@kevintngo](https://github.com/kevintngo)**. The engine, rendering, procedural levels, monsters, bosses and autopilot all come from that project. Full credit to them for the original game. Please see the original repository for its license and terms.

This version adds, among other things:

- **A fixed 12-depth run** ending in a final boss, THE VOIDLIGHT, and an ending cutscene. A portal opens in a window of the arena and she walks through. A white screen reads "You defeated the void", then she rests by a campfire in a mountain meadow while a small stats panel shows the results of the run.
- **Real stairwells between levels:** a walk-down stairwell with a flight of steps between depths. It can only be entered from the top.
- **Combat feel:** a reworked sword swing with wind-up, follow-through and a crescent trail. There's also a **charged attack**: hold Strike to charge, then release for a 360° spin slash with bigger reach, damage and knockback.
- **A pixel-art title screen** with a shield and sword, and a compass that stays centred at the top of the HUD.

## Screenshots

| | |
| --- | --- |
| ![Pixel-art title screen with the shield and sword](screenshots/title.jpg) | ![Exploring the first depth, a dark forest of pines](screenshots/explore.jpg) |
| ![A charged spin attack leaving a ring of light](screenshots/spin.jpg) | ![Walking down the stairwell to the next depth](screenshots/stairs.jpg) |
| ![A torch-lit hall on the second depth](screenshots/depth2.jpg) | ![Fighting the final guardian, THE VOIDLIGHT](screenshots/boss.jpg) |

### The ending

| | |
| --- | --- |
| ![A portal opens in the arena window and an exclamation mark pops up over her](screenshots/surprise.jpg) | ![She walks up to the glowing round window](screenshots/window.jpg) |
| ![White screen reading "You defeated the void"](screenshots/white.jpg) | ![The meadow with the small stats panel at the bottom right](screenshots/stats.jpg) |

## Playing

Open `index.html` in a modern browser (desktop or mobile). Press **Enter the Void** to start.

The game plays itself on **autopilot** until you take over. Pressing any movement key or touching the controls hands control to you.

| Keyboard | Touch | Action |
| --- | --- | --- |
| WASD / arrow keys | Left thumb | Move |
| Space | Sword | Strike (hold to charge) |
| Shift | Chevrons | Dash |
| E | Shield | Hold to block |
| C | Bow | Fire crossbow |
| F | Bolt | Cast lightning |
| V | Diamond | Toggle electric weapons |
| M | | Toggle sound |

Gamepads are supported too. On the victory screen, press Enter or tap to play again.

## How it plays

- **Depths:** each level is generated from a seed with one of many themes, such as reactor, hydroponics, cryo, foundry, flooded decks, chapel, brig and the Wolfwood forest. Find the key, open the gate and take the stairs down.
- **Bosses:** every depth ends with a guardian arena. Among them are Mother Thornroot, the Hollow Regent, the Entombed Admiral, the Dynamo Colossus and the Mainspring.
- **Loot:** weapons (sword, twin daggers, long spear…), shield and blade upgrades, a crossbow, lightning and credits.

## Building from source

The readable source lives in `src/`. The numbered files are joined in order into one script and wrapped by `src/00_head.html` and `src/99_tail.html`.

```sh
sh build.sh       # index.html: minified, packed, self-extracting (the shipped game)
sh build.sh dev   # dev.html: readable build with window.__vd test hooks
```

The build needs `node` (for syntax checks) and `python3`.

- `tools/minify.py` shortens identifiers.
- `tools/pack.py` compresses the result into a single HTML file.
- Browser API names that must not be renamed are listed in `tools/platform.txt`. When you use a new built-in (for example a new `Math` or `window` function), add its name there. Otherwise the minified build will break even though `dev.html` works.

## Credits

- Original game and engine: **[Voidlight](https://github.com/kevintngo/voidlight)** by [@kevintngo](https://github.com/kevintngo).
- This version: modified and extended from that project.

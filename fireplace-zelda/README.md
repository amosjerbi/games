# Feed the Fire

A cosy pixel-art fireplace game. Toss things from a tray into the hearth to keep the fire burning, earn fairies that turn the flames blue and purple, and catch the one that gets away.

It started as a Nintendo DS game. This folder holds the three.js edition for phones and browsers, plus the DS build itself.

**Play it at https://games.ajerbi.com/fireplace-zelda/index.html**

![The hearth with the tray of things to throw on the right](screenshots/start.jpg)

## How to play

Tap something in the tray to toss it into the fire, or drag it and flick it to throw it where you aim. Each thing burns and feeds the heat bar. After each feed the fire holds its strength for a few seconds, then slowly dies down, so keep it fed.

![Things flying into the fire](screenshots/toss.jpg)

Some things burn better than others:

| Fuel | Things |
|---|---|
| Strong | Heart, crate, chest, log |
| Good | Bomb, wooden shield, twigs, clay ocarina, paper |
| Weak | Gem, pear, pot, coin, stone |

The bottled pink fairy is the strongest fuel of all. A bomb burns at once, with a big bang and a shake of the camera. The clay ocarina always stays on the mantel: the tray throws a copy of it.

## Fairies and coloured flames

- **Blue:** fill the heat bar and a blue fairy appears in the tray. Throw it in and it rises, loops round the arch and dives into the fire. The flames turn blue and burn full for about 20 seconds while the bar drains.
- **Purple:** fill the bar again during the blue flames to earn a purple fairy. It brings the brightest fire, which lasts about 25 seconds.

| Blue fairy diving in | Blue flames | Purple flames |
|---|---|---|
| ![The blue fairy looping round the arch](screenshots/wisp.jpg) | ![The fire burning blue](screenshots/blue.jpg) | ![The fire burning purple](screenshots/purple.jpg) |

## The fairy that gets away

Now and then during coloured flames, the fairy slips out of the fire. The flames go back to red and the fairy floats round the room. Throw the empty bottle into the fire to catch it. Miss, and it flies away.

![A fairy loose in the room](screenshots/loose.jpg)

Fairies and the bottle are used up when you throw them, so you have to earn them again.

## Controls

| Action | Touch or mouse | Keyboard |
|---|---|---|
| Toss | Tap a thing, or drag and flick it | Arrows to pick, Enter or Space to toss |
| Hold the fire (pause) | Pause button | P or Esc |
| Sound | Speaker button | M |
| Pixel look on or off | PX button | X |

<img src="screenshots/phone.jpg" alt="Portrait layout on a phone: the hearth on top, the tray below" width="260" align="right">

## Any screen

The game fills any screen. In landscape the tray sits on the right, as in the screenshots above. On a phone held upright the hearth is on top and the tray below, like the DS's two screens. It works with touch, mouse or keyboard. The pixel look (on by default) renders the room at a low resolution for crisp pixels, and turning it off gives a smooth picture.

## How it's built

- `index.html` is the page: the layout, the tray and the heat bar.
- `game.js` holds the game: the rules, the flame shader, the fairies, the throws and the sound.
- `data/scene_data.js` holds the room, the throwables, their tray icons and the fire recording. It's exported from the DS build by `tools/export_web.py`, so the scene matches the DS game exactly.
- `vendor/three.min.js` is the copy of three.js the page loads, so it runs straight from disk.
- `feedthefire.nds` is the original Nintendo DS build. It runs in a DS emulator or on DS hardware with a flashcart.

The rules are the same as the DS version's: the hold after each feed, the decay, the fairies' coloured boosts, and the loose fairy and the bottle.

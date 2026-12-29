# DADESTRUCTION: Don't tell wifey

![The intro screen: the DADESTRUCTION title with cereal and milk boxes flying out from it, beside Dad, the girl and the cat on her head](docs/screenshots/title.jpg)

A dad, a bat and a supermarket full of breakable things. Run down eight aisles, smash everything on the shelves and rack up as much damage (in ₪) as you can.

DADESTRUCTION is a cartoonish 3D browser game built with Three.js, Rapier physics and Vite.

| | |
|---|---|
| ![The opening: a fireball throws cereal and milk boxes in every direction](docs/screenshots/smash.jpg) | ![Dad sprinting with speed lines and dust, and a helper ready in the boost meter](docs/screenshots/boost.jpg) |
| **Things explode** | **Dad sprints** |
| ![Dad smashing retro consoles in Retro Game](docs/screenshots/4-pixel-palace.jpg) | ![The girl flossing beside Dad and the cat on the finished pyramid](docs/screenshots/pyramid.jpg) |
| **Shelves empty** | **The girl flosses** |

## Play

**[Play it in your browser](https://games.ajerbi.com/dadestruction/)**

Or download this folder and double-click `index.html`. It opens the built game in `dist`, with no server needed.

The text uses the Rubik font from Google Fonts. Without internet, the game falls back to another font.

## Controls

Tap or click to start (Enter or Space also works). Doing so during the title animation skips to the end of it, and the next tap starts the game. If the browser blocked sound when the page opened, a tap during the animation replays it with sound instead. The speaker button at the top left turns the background music off and on; the sound effects keep playing.

| Action | Keys |
|---|---|
| Move and choose which side to hit | `←` `→` or `A` `D` |
| Aim at a higher or lower shelf | `↑` `↓` or `W` `S` |
| Boost | Hold `Shift` |
| Use a helper | `Space`, or tap its picture in the boost meter |
| Pause | `Esc` |

With a mouse or touch screen, press and hold on the side and height you want to hit, or swipe left or right to dash across. On touch screens, hold the round lightning button to sprint. It fills up as your boost charges.

## How it works

- **Wifey texts first.** Before the first aisle a message asks Dad to get just milk. The later aisles start straight away.
- **Dad runs by himself.** You steer, pick a side and aim at a shelf.
- **Shelves have gaps.** Each side stocks only some heights, and they change every few metres, so hunt for the products with your bat.
- **Smashing fills the boost meter.** Expensive items fill it faster. Boosting makes Dad sprint.
- **Avoid the shoppers.** Bumping into one, or catching one with a low swing, costs up to 35% boost.
- **Keep hitting** to build your streak. It pays ×2 at 25 hits, ×3 at 75 and ×5 at 150, and ends after 1.5 seconds without a smash or when you bump a shopper.
- **Stars:** up to five per aisle. One for meeting the target, then one more at 1.2, 1.4, 1.6 and 1.8 times it.
- **Unlockable bats:** collect stars to swap the wooden bat for a baguette (5), a frying pan (12) or a rubber chicken (20). Turn all white in Sugar Rush to unlock the big sugar spoon. Pick one after any aisle. The girl uses the same one as Dad.
- **Progress is saved** in your browser after each aisle, so you can continue later.
- **Each aisle has a damage target.** You move on to the next aisle even if you miss it.
- **The damage counter** starts over on every aisle. The ending shows the total for the whole run.
- **On an upright phone** the ending moves in on the dancing family, and you swipe up to read each aisle's damage.

![The end of an aisle: CLEAR!, with the number of items smashed and the target met](docs/screenshots/clear.jpg)

### Helpers

Run through the glowing portraits to collect a helper. It waits in the boost meter until you use it, and the ring around it shows the time left. The three take turns appearing. The girl and the cat last three seconds, Giant Dad five.

| | |
|---|---|
| ![The girl running beside Dad, smashing the opposite shelf](docs/screenshots/double-bat.jpg) | ![The cat leaping between the shelves](docs/screenshots/cat-berserk.jpg) |
| **Double Bat**<br>The girl runs beside you and smashes the opposite shelf. | **Cat Berserk**<br>The cat leaps from side to side, clawing through the shelves. |

**Giant Dad** grows huge for five seconds, smashes every shelf on both sides and sends shoppers flying. The streak can't break while it lasts.

## The aisles

![Dad at the start of the first aisle, in front of the store doors](docs/screenshots/intro.jpg)

| | |
|---|---|
| ![Sugar Rush](docs/screenshots/sugar-rush.jpg) | ![Coffee Shop](docs/screenshots/coffee-shop.jpg) |
| **1. Sugar Rush**<br>White sugar from end to end, ₪2 a pack. Grab the girl's bubble and call her in, and she stays to the end of the aisle. You are white all over after 50 packs. Boost stays full here, and bumping a shopper costs nothing.<br>Target: ₪480 | **2. Coffee Shop**<br>Beans, mugs, tins, capsules, moka pots and espresso machines.<br>Target: ₪158,000 |
| ![Breakfast Rush](docs/screenshots/1-breakfast-rush.jpg) | ![Sweet Cake](docs/screenshots/2-bakery-blitz.jpg) |
| **3. Breakfast Rush**<br>Cereal and dairy, packed tight.<br>Target: ₪2,100 | **4. Sweet Cake**<br>Cakes, bread and doughnuts. Flour sacks burst into clouds.<br>Target: ₪3,500 |
| ![Toys R' Now](docs/screenshots/3-toy-parade.jpg) | ![Retro Game](docs/screenshots/4-pixel-palace.jpg) |
| **5. Toys R' Now**<br>Teddies, robots, race cars and playsets.<br>Target: ₪9,300 | **6. Retro Game**<br>Retro consoles, cartridges and mini arcades, some behind glass. Golden arcades are worth ₪2,990 and add 40% boost.<br>Target: ₪49,000 |
| ![Electro Store](docs/screenshots/5-gadget-lab.jpg) | ![TV Room](docs/screenshots/6-screen-storm.jpg) |
| **7. Electro Store**<br>Laptops, phones, cameras and speakers.<br>Target: ₪50,000 | **8. TV Room**<br>Walls of glowing TVs.<br>Target: ₪115,000 |

## The grand finale

After the last aisle, the things you smashed rain down and pile up on a pyramid with one tier per aisle. The family lands on top to celebrate: the girl does the floss, and the cat does a little dance beside Dad.

| | |
|---|---|
| ![Products raining onto the pyramid](docs/screenshots/pyramid-building.jpg) | ![The girl flossing beside Dad and the cat on the finished pyramid](docs/screenshots/pyramid.jpg) |

## Development

You need Node.js 20.19+ or 22.12+.

```sh
npm install
npm run dev      # live version while you edit
npm run build    # builds the game into dist/ (keep its music files beside index.html)
```

Double-clicking `index.html` always opens the last build, so run `npm run build` to see your changes there. The website plays that build too, so commit `dist` along with your changes.

To start at a specific aisle, add `?level=4` (1 to 6) to the address. This also skips the title screen. The finale then only includes the aisles you played.

| To change | Edit |
|---|---|
| Aisle order, length, speed and targets | `levels` in `src/config.js` |
| Boost, streak, helpers and penalties | `config` in `src/config.js` |
| Gaps on the shelves | `stockedShare` and `stockStretch` in `src/config.js` |
| Product names, prices and colours | `src/products.json` |
| Bakery and Retro Game shelves | `src/specialty.js` |
| Toy, gadget and TV shelves | `src/departments.js` |
| Cereal and dairy shelves | `src/store.js` |
| Title screen | `src/title.js` |
| Opening explosion | `src/opening.js` |
| Cereal box beside the title | `src/snack.js` |
| Boxes around the title | `src/floaters.js`, `src/outward.js` |
| Title poses of Dad, the girl and the cat | `src/title-poses.js`, or the sliders below |
| Store entrance behind Dad | `src/entrance.js` |
| Ending pyramid | `src/finale.js` |
| Sounds | `src/audio.js` |
| Music tracks | The files in `music/`, listed in `src/music.js` |
| Music volume | `musicVolume` in `src/config.js` |

### Tuning the title poses

```sh
npm run pose
```

This opens the title screen with a [DialKit](https://dialkit.dev) panel of sliders for Dad, the girl and the cat, one section each. **Save** writes that section's pose into `src/title-poses.js`. Run `npm run build` afterwards to update the double-click version.

You can also add `?dev` to the address of the built game. There the panel has **Copy** instead of **Save**.

If your system has Reduce Motion turned on, the game skips the motion blur, speed lines and the falling animations in the title screen and finale. The family still dances at the end. Touch screens keep the boost lines and still watch the pyramid being built.

## Credits

The music was made with [ElevenMusic](https://elevenmusic.io/).

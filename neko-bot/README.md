# Neko vs Bot

Open [index.html](index.html) in a WebGL browser. The room runs offline without a build step. Keep the folders below beside the launch file.

| Path | Contents |
| --- | --- |
| `index.html` | Room controls and script loading order |
| `styles/room.css` | Interface styles and animations |
| `src/room.js` | Three.js scene, furniture, inventory, lighting, and editing |
| `src/spills.js` | Hinged doors, falling contents, spills and other reversible night reactions |
| `src/cat/` | Cat movement, interactions, mischief, litter, and bedtime |
| `vendor/three.min.js` | Local Three.js library |

See the [cat guide](docs/CAT.md) for behaviors and how to add new interactions. The [original brief](docs/brief.txt) is also in `docs/`.


## The apartment

Use the chevrons or arrow keys to choose a cat on the rooftop. Drag the 3D preview to rotate it. **Start now** gives you 90 seconds from midnight to 6 AM. Click furniture to smash it and see its repair cost. The cat runs to the target and swipes. A price covers the whole furniture group, including objects on top. A damaged piece can stay in place. For example, the fridge opens and groceries tumble out. One vacuum cleans the whole apartment, even offscreen. Your score is the sum of outstanding damage in all five rooms. Reach $1,200 to slow the vacuum to half speed for the rest of that night, even if your score drops. A completed cleanup removes the full item value from your score and restores the item for another strike. After finishing an item the vacuum stays if at least $500 remains. Otherwise it chooses the highest damage value less $80 per doorway via the hallway. The blue arrow gives 2.5 seconds of warning before it heads for the door. The penalty only affects routing. Click bare floor or use the arrow keys to move. Hold Shift with the arrows to run. Space sends the cat to smash the closest item. Press Enter to open the door menu, then use the arrows and Enter to choose a destination. The clock pauses in the destination menu and while the game is hidden. At dawn or after End night, the tour skips rooms without outstanding damage. If every room is intact, the scorecard opens immediately. Repair prices appear above the damage and fly into the room subtotal. Press the right chevron to move on after each subtotal. The left chevron goes back. The last right chevron opens the animated bill. Select **Play again** on the receipt to start a fresh night.

**Deco Home** (the home icon at the top left of the start screen) opens the editor. Use the room selector to switch spaces and **Redesign** to generate another arrangement for the current room. The game keeps edits for the current page session. A new night restores the decorated apartment and clears the bill. Reloading generates a fresh apartment. The original **Bedtime** prediction game is still in the editor.

- `art/neko-deco.svg` and `src/rooftop.js` draw the wordmark, skyline and interactive 3D cat picker.
- `src/furniture.js` builds the additional Three.js furniture.
- `src/layout.js` runs a local beam search. It tests furniture footprints, reserves the central doorway aisle and scores likely arrangements by room function and proximity. It needs no external model or network.
- `roomInsets` in `src/layout.js` makes a room narrower: the bathroom pulls each side wall in by 1.8. `setInset` in `src/room.js` moves the walls and floor, and the cat, debris and drag limits all follow the shared `inset` value.
- `src/music.js` loops `music/sweet-surprise-v2.mp3` as background music. It starts on the first click or key press (browsers block sound before that) and pauses while the tab is hidden. The speaker button next to the pause button in the night bar mutes it, and the choice is saved in `localStorage`.
- On tall phone screens (width/height under 0.8), `tallView()` in `src/room.js` gives the night a steeper, closer camera that follows the cat (`frameNight` in `src/apartment.js`). Phones in portrait skip the morning room tour: `src/selfie.js` renders the cat pulling funny faces in front of each wrecked room, and `src/recap.js` shows those photos as a swipeable full-screen gallery with the total and Play again over every photo. Desktop and landscape keep the tour and the receipt table.
- `src/apartment.js` manages room snapshots, travel, damage and scoring. `styles/apartment.css` styles the picker and game controls.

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

Use the chevrons or arrow keys to choose a cat on the rooftop. Drag the 3D preview to rotate it. **Start now** gives you 90 seconds from midnight to 6 AM. Click furniture to smash it and see its repair cost. The cat runs to the target and swipes. A price covers the whole furniture group, including objects on top. A damaged piece can stay in place. For example, the fridge opens and groceries tumble out. One vacuum cleans the whole apartment, even offscreen. Your score is the sum of outstanding damage in all five rooms. Reach $1,200 to slow the vacuum to half speed for the rest of that night, even if your score drops. A completed cleanup removes the full item value from your score and restores the item for another strike. After finishing an item the vacuum stays if at least $500 remains. Otherwise it chooses the highest damage value less $80 per doorway via the hallway. The blue arrow gives 2.5 seconds of warning before it heads for the door. The penalty only affects routing. Click bare floor or use the arrow keys to move. Hold Shift with the arrows to run. Space sends the cat to smash the closest item. Press Enter, click the door, or tap the top bar (or the room name in it) to open the door menu, then use the arrows and Enter to choose a destination. Rooms with the lamp or TV on are filmed in color; a room with no light on switches to the green night-vision camera. Smashing the cabinet blows its lamp: the light flickers out and the room stays dark for the rest of the night, even after the vacuum repairs the cabinet. The clock pauses in the destination menu and while the game is hidden. At dawn or after End night, the receipt adds up each room, with snapshots of the cat's selfies in front of the wrecked rooms pinned above it. Tap a snapshot for a full-screen gallery: swipe, or on desktop use the side arrows or arrow keys, and close it (or press Escape) to return to the receipt. If every room is intact, the receipt has no photos. Select **Play again** to start a fresh night.

**Deco Home** (the home icon at the top left of the start screen) opens the editor. Use the room selector to switch spaces and **Redesign** to generate another arrangement for the current room. The game keeps edits for the current page session. A new night restores the decorated apartment and clears the bill. Reloading generates a fresh apartment. The original **Bedtime** prediction game is still in the editor.

- `art/neko-deco.svg` and `src/rooftop.js` draw the wordmark, skyline and interactive 3D cat picker.
- `src/furniture.js` builds the additional Three.js furniture.
- `src/layout.js` runs a local beam search. It tests furniture footprints, reserves the central doorway aisle and scores likely arrangements by room function and proximity. It needs no external model or network.
- `roomInsets` in `src/layout.js` makes a room narrower: the bathroom pulls each side wall in by 1.8. `setInset` in `src/room.js` moves the walls and floor, and the cat, debris and drag limits all follow the shared `inset` value.
- `src/music.js` loops `music/sweet-surprise-v2.mp3` as background music. It starts on the first click or key press (browsers block sound before that) and pauses while the tab is hidden. The speaker button next to the pause button in the night bar mutes it, and the choice is saved in `localStorage`.
- On tall phone screens (width/height under 0.8), `tallView()` in `src/room.js` gives the night a steeper, closer camera that follows the cat (`frameNight` in `src/apartment.js`). On every screen, `src/selfie.js` renders the cat pulling funny faces in front of each wrecked room (wide photos on desktop pull the lens back), and `src/recap.js` pins up to four of them to the receipt and opens a swipeable full-screen gallery from any of them.
- `src/apartment.js` manages room snapshots, travel, damage and scoring. `styles/apartment.css` styles the picker and game controls.

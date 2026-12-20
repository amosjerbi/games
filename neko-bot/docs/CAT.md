# Room cat

Open [index.html](../index.html) at the project root. The cat scripts live in `src/cat/` and Three.js lives in `vendor/`. Select the cat to change its pose, face, or perch. **Roaming** switches to **Stay**. **Bedtime**, at the right end of the top bar, is the main action: it starts a round of bedtime bets.

## Mischief

Select the cat and click **Mischief** to encourage a surprise. The cat prefers pranks it hasn't recently tried, subject to which objects it can reach. Try placing the cardboard box, leaving the CRT on, or positioning the bed by the curtains. **Stay** pauses roaming. An ignored call can be repeated immediately.

**Pick a prank…** lets you request one of 46 tricks. Unavailable tricks are dimmed when you open the list. The cat needs a clear route, the right furniture and sometimes a recent change. Try these combinations.

- Turn off the TV for **TV addiction**. The cat may turn it back on.
- Drag furniture for **Undo decorating**. Put an item into inventory for **Claim a cleared spot**.
- Place a box for **Walking box**, or leave slippers on the floor for **Slipper skating**.
- Keep a working monitor on the desk for **Accidental selfie** and add a keyboard for **Meow spam**.
- Leave at least three small objects out for **3 AM ritual**. The cat favors this trick during the 3 AM hour, but you can request it anytime.
- **Blame the plant** uses the palm if reachable, otherwise the desk plant.

**Catch the cat** by clicking it during a prank or selecting it again in the item list. It freezes, faces the camera, blinks twice, and washes a paw. Press Escape, select something else, switch views, or rotate the room more than 12 degrees to let it resume after its innocent act.

**Tidy up** clears the cat's mess without undoing your layout. Most visible messes also clear after about 72 seconds of active simulation. Repeatedly tidying a favorite target or returning it from inventory increases its attraction. This memory lasts until you reload. The lazy, curious and chaotic weights shift with local time and time spent in the room.

The newer tricks live in `cat-antics.js`. Add an ID to `labels` for the menu, then use `floor()` or `seat()` in `offers()` to register reachable targets by room item name. Use `start()` for effects, `act()` for the cat's pose, and `end()` for cleanup. Furniture rearrangements use temporary visual copies so your saved layout stays intact.

In `cat-mischief.js`, add new candidates in `offers()` and register the action in `tricks`. Use `act()` for short poses. For a lingering effect, call `effect()` from `start()` and add meshes under its root. Use `move()` or `temp()` to animate an existing piece. List every item a prank depends on so editing those items clears just that effect.

## Litter box

The cat needs a bathroom trip about every 90–130 seconds of active roaming (the first comes after about 40 seconds). If the **Litter box** is in the room and reachable, the cat hops in, squats and kicks sand out. If it's stored or unreachable, the cat has an accident on the rug, the bed or the floor. A cartoon puddle with stink lines and flies appears, plus a damage stamp such as "Rug ruined – $300". Putting the box away makes the next trip urgent (about 15 seconds). Puddles stay until **Tidy up**, even if you move the rug or bed. The logic lives in `cat-litter.js`. In the console, `life.litter.need` shows the timer and `life.litter.force()` triggers a trip now.

## Bedtime bets

Click **Bedtime**, then pick 3 things you think the cat will ruin by morning, by tapping them in the room or in the list. **Go to bed** dims the room and locks editing. The cat then runs a sped-up night (11 PM → 7 AM, about 35 seconds, or use **Fast-forward**) and mostly picks mischief. In the morning each bet flips to Ruined or Survived, and a gauge fills to 0, 33, 67 or 100. **Tidy up** clears the mess. **Bet again** keeps your picks. Only damaging pranks count as ruining something: scratching, digging, knocking off, stealing, sweeping the desk, pulling curtains, unplugging, accidents and the like. Night length, speed and the list of items you can bet on are at the top of `cat-night.js`. In the console, `night.ruined` lists what was ruined tonight.

## Adding interactions

1. Register a mesh with the editor's `part()` function. The exact item name is the key in `catFixtures` in `cat-life.js`. For example, a second floor cushion could use `{tags:['seat','soft'], solid:[.75,.65,.36]}`. The three numbers are local half-width, half-depth and full obstacle height. Leave out `solid` for walkable mats or small props on other furniture.
2. For a new raised seat, add an entry to `supports` in `src/room.js`, for example `{width:1.4, depth:1.2, y:.36, z:0}`. These are full usable seat dimensions, the seat height and the local front/back offset. Also add floor drag bounds to `constrain()` and put the item in a collection. Props use their parent group's local coordinates.
3. In `zones(nav)`, use `offer()` for a floor destination or `on()` for a jump onto a support. For example, books within 3.45 floor units of a window offer a reading spot. The picker considers recent activities, the last edit, weights and reachability.
4. For a new action, choose a pose and duration in `arrive()`, animate the body in `catRig.animate()`, and put any temporary props in `catEffects`. Keep animation transforms out of the stored furniture layout. If adding a new way to edit the room, call `life.edit(item.name)` when the edit finishes.

Navigation uses a flood fill over a grid with rotated obstacle footprints, then trims the path using clear sight lines. A hop samples the same arc used to animate it. This is approximate collision clearance, so check custom shapes and tight layouts in the room.

For debugging in the browser console, `life.state` reports the current state and `life.spots()` lists reachable interactions. To test reading, move the window toward the back of the left wall and put the shelf with its books near that corner. To test loafing, place the stored box on open floor.

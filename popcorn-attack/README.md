# Popcorn Attack

A first-person arcade game set in a dark, low-poly cinema. From a back-center seat, throw popcorn at viewers who light up their phones. Keep the audience immersed until the car on the movie screen reaches the checkered flag.

## Play

Open [index.html](./index.html) in a desktop or mobile browser with WebGL 2 enabled. The game runs offline from this single file. No installation, build step, or web server is required.

Choose **Snowfall**, **Rail Yard** or **Quarry** in the upper left, then select **Click to Play** (**Tap to Play** on touch screens). Each level lasts 60 seconds. The time left and your score are at the top left.

| Control | Action |
| --- | --- |
| Move the mouse | Aim the crosshair |
| Left-click | Throw a kernel |
| Hold left-click during rapid fire | Throw continuously |
| Right-click or R | Refill the bucket |
| Esc or the pause button | Pause or resume |
| Speaker button | Toggle sound |

The game pauses when the browser window loses focus. The bucket holds eight kernels and recovers one every 0.85 seconds between throws. Clicking with an empty bucket reloads it. The game shows no popcorn counter.

### Touch controls

Swipe to aim and lift your finger to throw. During rapid fire, hold to keep throwing. Tap with an empty bucket to reload.

### Mobile layout

- In portrait, the movie screen shrinks so both side edges stay visible, and all 19 viewers sit in four rows that fit the screen. Wider views keep the original theater layout.
- The hand, aiming circle, title, play button and the pause and sound buttons are larger on phones.

### Pause screen

Pausing shows the level, the points scored in it, the total score, the best streak and the score for each finished level.

## Read the movie screen

**The car shows time. The glowing road shows immersion.** The car travels at a steady pace toward the finish, and the countdown at the top left shows the seconds left, turning red for the last 10. The lit section can shrink or grow independently of the car.

- Immersion starts at 100%. While phones are lit, it drains by 2 percentage points per second, plus 1.5 for each lit phone. Put every phone away to stop the drain.
- The road glows cyan like the phones and turns red below 30%. Each successful hit restores 11 percentage points, capped at 100%, and triggers a brief flash.
- If the light disappears, the movie is ruined. Reach the finish with immersion remaining to clear the level.

## Aiming and scoring

Aim at a glowing phone, its floating exclamation mark, or the distracted viewer’s head. A hit makes the viewer duck, puts the phone away, and scatters popcorn. Viewers without active phones turn around angrily when hit.

| Result | Score | Effect |
| --- | ---: | --- |
| Hit a distracted viewer | +100 | Restore 11 points of immersion and extend the streak |
| Hit a distracted viewer during rapid fire | +200 | Restore 11 points of immersion and extend the streak |
| Hit an undistracted viewer | −50 | Lose 10 points of immersion and reset the streak |
| Hit the movie screen | −50 | Ripple the screen like a hanging sheet and reset the streak |
| Miss everything | 0 | Reset the streak, except during rapid fire |

Every fifth consecutive hit grants **four seconds of rapid fire** with golden kernels and unlimited ammo. Phones appear more often as the round progresses and on each later level, and can light up in pairs after 10 seconds.

## Levels

All three levels are overhead night drives with the same snowy artwork. Each has its own road, and only the car, the road light and the falling snow move.

1. **Snowfall** follows a dark car through a snowy industrial yard. Amber lamps, headlights, and red taillights stand out against cool blue shadows.
2. **Rail Yard** takes the car from upper left to lower right, past parked ore wagons on sidings.
3. **Quarry** follows a haul truck on a road with one deep dip, past frozen ponds.

All levels are available from the title screen.

### Between levels

- Finishing Snowfall or Rail Yard starts the next level straight away, with no popup.
- Score and best streak carry from level to level. Ammo, immersion and the current streak start fresh. Kernels still in the air when the car finishes are counted.
- Finishing Quarry shows **Movie Ended** with your scores until you select **Play Again**, which starts over at Snowfall.
- A loss shows **Game Over** and waits for **Retry Level**, which restores the score you had when that level started.

## Development summary

- Built the theater in Three.js with descending red seats, curtains, wall lamps, aisle lights, and audience models adapted from the supplied `dadestruction` project.
- Darkened the auditorium and widened the soft glow around the projection. It casts a cool night-time glow.
- Added a striped bucket and an animated throwing hand, modelled in Blender, together on the lower right. Kernels leave the fingertips, spin through an arc, and burst into particles on impact.
- Replaced the original space-themed projection with three overhead driving scenes. The title screen previews the selected level before the clock starts.
- Moved the immersion indicator from the upper-left HUD onto the road. The HUD shows time and score. The drain grows with the number of lit phones, and a hit refills 11 points.
- Added synthesized Web Audio effects for throws, hits, penalties, reloads, round transitions, and projector hum. Phone activation is silent, with a cyan glow, beam, and pulsing marker as the cue.

## Hand tuning (development)

Add `#tune` to the end of the address to show a button that opens a [DialKit](https://dialkit.dev) panel for posing the hand. The panel downloads from jsDelivr, so it needs a connection.

## Project files

| File | Purpose |
| --- | --- |
| [index.html](./index.html) | Current game, including Three.js, character models, procedural artwork, sound, and game logic |
| [prompt.md](./prompt.md) | Original game brief |

The current game draws each animated movie on a canvas and maps it onto the 3D screen. To adjust the game, look for `drive()` and `immersion()` for road rendering, `play()` for pacing and drain, `impact()` for rewards and penalties, and `layouts` and `prepareNight()` for each level’s road and scenery.

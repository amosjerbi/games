# Popcorn Attack

A first-person arcade game set in a dark, low-poly cinema. From a back-center seat, throw popcorn at viewers who light up their phones. Keep the audience immersed until the car on the movie screen reaches the checkered flag.

## Play

Open [index.html](./index.html) in a desktop or mobile browser with WebGL 2 enabled. The game runs offline from this single file. No installation, build step, or web server is required.

Choose **Snowfall**, **Rail Yard** or **Quarry** in the upper left, then select **Click to Play**. Each level lasts 60 seconds.

| Control | Action |
| --- | --- |
| Move the mouse | Aim the crosshair |
| Left-click | Throw a kernel |
| Hold left-click during rapid fire | Throw continuously |
| Right-click or R | Refill the bucket |
| Esc or the pause button | Pause or resume |
| Speaker button | Toggle sound |

The game pauses when the browser window loses focus. The bucket holds eight kernels and recovers one every 0.85 seconds between throws. Clicking with an empty bucket reloads it.

### Touch controls

Swipe to aim and lift your finger to throw. During rapid fire, hold to keep throwing. Tap with an empty bucket to reload.

### Mobile layout

- In portrait, the movie screen shrinks so both side edges stay visible, and all 19 viewers sit in four rows that fit the screen. Wider views keep the original theater layout.
- The score and popcorn counters are larger on touch devices and narrow windows.

## Read the movie screen

**The car shows time. The glowing road shows immersion.** The car travels at a steady pace toward the finish, and the countdown shows the seconds left. The lit section can shrink or grow independently of the car.

- Immersion starts at 100%. While any phone is lit, it drains by 3.9 percentage points per second. Extra phones and elapsed time never increase that rate. Put every phone away to stop the drain.
- The road glows cyan like the phones and turns red below 30%. Each successful hit restores 15 percentage points, capped at 100%, and triggers a brief flash.
- If the light disappears, the movie is ruined. Reach the finish with immersion remaining to clear the level.

## Aiming and scoring

Aim at a glowing phone, its floating exclamation mark, or the distracted viewer’s head. A hit makes the viewer duck, puts the phone away, and scatters popcorn. Viewers without active phones turn around angrily when hit.

| Result | Score | Effect |
| --- | ---: | --- |
| Hit a distracted viewer | +100 | Restore 15 points of immersion and extend the streak |
| Hit a distracted viewer during rapid fire | +200 | Restore 15 points of immersion and extend the streak |
| Hit an undistracted viewer | −50 | Lose 6 points of immersion and reset the streak |
| Hit the movie screen | −50 | Ripple the screen like a hanging sheet and reset the streak |
| Miss everything | 0 | Reset the streak, except during rapid fire |

Every fifth consecutive hit grants **four seconds of rapid fire** with golden kernels and unlimited ammo. Phones appear more frequently as the round progresses and can light up in pairs after 18 seconds.

## Levels

All three levels are overhead night drives with the same snowy artwork. Each has its own road, and only the car, the road light and the falling snow move.

1. **Snowfall** follows a dark car through a snowy industrial yard. Amber lamps, headlights, and red taillights stand out against cool blue shadows.
2. **Rail Yard** takes the car from upper left to lower right, past parked ore wagons on sidings.
3. **Quarry** follows a haul truck on a road with one deep dip, past frozen ponds.

All levels are available from the title screen.

### Between levels

- Finishing Snowfall or Rail Yard shows a **Movie Ended** popup with the name of the next level. It closes after two seconds and the next level starts on its own.
- Score and best streak carry from level to level. Ammo, immersion and the current streak start fresh. Kernels still in the air when the car finishes are counted.
- Finishing Quarry keeps the popup open with the total score until you select **Play Again**, which starts over at Snowfall.
- A loss shows **Game Over** and waits for **Retry Level**, which restores the score you had when that level started.

## Development summary

- Built the theater in Three.js with descending red seats, curtains, wall lamps, aisle lights, and audience models adapted from the supplied `dadestruction` project.
- Darkened the auditorium and widened the soft glow around the projection. It casts a cool night-time glow.
- Added a striped bucket and an animated throwing hand together on the lower right. Kernels leave the fingertips, spin through an arc, and burst into particles on impact.
- Replaced the original space-themed projection with three overhead driving scenes. The title screen previews the selected level before the clock starts.
- Moved the immersion indicator from the upper-left HUD onto the road. The HUD keeps score and ammo visible. The final balance uses fixed drain and a 15-point refill per hit.
- Added synthesized Web Audio effects for throws, hits, penalties, reloads, round transitions, and projector hum. Phone activation is silent, with a cyan glow, beam, and pulsing marker as the cue.

## Project files

| File | Purpose |
| --- | --- |
| [index.html](./index.html) | Current game, including Three.js, character models, procedural artwork, sound, and game logic |
| [index-0.html](./index-0.html) | Earlier standalone version with the original space-themed projection |
| [prompt.md](./prompt.md) | Original game brief |

The current game draws each animated movie on a canvas and maps it onto the 3D screen. To adjust the game, look for `drive()` and `immersion()` for road rendering, `play()` for pacing and drain, `impact()` for rewards and penalties, and `layouts` and `prepareNight()` for each level’s road and scenery.

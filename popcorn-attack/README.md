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
| Hold the bucket, the right mouse button or R | Refill the bucket |
| Esc or the pause button | Pause or resume |
| Speaker button | Toggle sound |

The game pauses when the browser window loses focus. The bucket holds 12 throws and does not refill by itself. The popcorn in the tub drops as you throw, and there is no number counter. Press and hold the bucket to refill it, which takes about 1.5 seconds from empty. You cannot throw while refilling. A prompt appears when the bucket is empty.

### Touch controls

Swipe to aim and lift your finger to throw. During rapid fire, hold to keep throwing. Press and hold the bucket to refill it.

### Mobile layout

- In portrait, the movie screen shrinks so both side edges stay visible, and all 19 viewers sit in four rows that fit the screen. Wider views keep the original theater layout.
- The hand, aiming circle, title, play button and the pause and sound buttons are larger on phones.

### Pause screen

Pausing shows the level, the points scored in it, the total score, the best streak and the score for each finished level.

## Read the movie screen

**The car shows time. The glowing road shows immersion.** The car travels at a steady pace toward the finish, and the countdown at the top left shows the seconds left, turning red for the last 10. The lit section can shrink or grow independently of the car.

- Immersion starts at 100%. While phones are lit, it drains by 2 percentage points per second, plus 1.5 for each lit phone. A caller counts as 1.6 phones, and a child’s watch does not drain it. Put every phone away to stop the drain.
- The road glows cyan like the phones and turns red below 30%. Each successful hit restores 11 percentage points, capped at 100%, and triggers a brief flash.
- If the light disappears, the movie is ruined. Reach the finish with immersion remaining to clear the level.

## Viewers

| Marker | Viewer | What to do |
| --- | --- | --- |
| Blue exclamation mark | Regular phone | Hit once |
| Yellow lightning bolt | Texter, whose phone goes dark after about 3 seconds | Hit quickly for a 100-point bonus |
| Orange 2 | Caller, with the phone at an ear | Hit twice |
| Green watch | Kid with a glowing watch, whose light goes out after about 3.5 seconds | Do not throw |

Texters, callers and kids first appear early in Snowfall, each with a short tip.

### Contagion

A regular phone or a call left on too long lights up the nearest free seat, with a spark jumping across. The marker swells and pulses just before it spreads. The wait is about 6.5 seconds in Snowfall and gets shorter on later levels. Phones stop spreading once eight are lit.

### Retaliation

A kid you hit climbs up on the seat for 3.5 seconds, in a green shirt, blocking your view and your throws.

### Revolt

Every eighth phone you put away, the audience rises in a wave from left to right and turns to look at you. Seven to nine viewers stand for about 4.5 seconds, starting with those you hit. At least half of each row stays seated, so there are gaps to throw through. While anyone is standing, phones do not spread. A warning appears two hits before a revolt.

## Aiming and scoring

Aim at a glowing phone, its floating exclamation mark, or the distracted viewer’s head. A hit makes the viewer duck, puts the phone away, and scatters popcorn. Viewers without active phones turn around angrily when hit.

| Result | Score | Effect |
| --- | ---: | --- |
| Hit a distracted viewer | +100 | Restore 11 points of immersion and extend the streak |
| Hit a distracted viewer during rapid fire | +200 | Restore 11 points of immersion and extend the streak |
| Hit a texter | +200 (+300 during rapid fire) | Restore 11 points of immersion and extend the streak |
| First hit on a caller | +50 | The marker changes from 2 to 1 |
| Second hit on a caller | +200 (+300 during rapid fire) | Restore 11 points of immersion and extend the streak |
| Hit a kid with a watch | −100 | Lose 10 points of immersion and reset the streak |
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

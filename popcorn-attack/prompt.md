The Game Creation Prompt
Role: Act as an expert game developer. Build a playable, 3D low-poly arcade game using Three.js / HTML5 / JavaScript (all in a single self-contained file) called "Silence the Screens".

Core Concept & Perspective:

Setting: A dark, cozy movie theater viewed from a first-person perspective, sitting in one of the back-center seats.

The View: Rows of red low-poly theater seats descend toward a large glowing cinema screen at the front. The screen plays a colorful, animated loop (e.g., shifting geometric shapes, a simple retro countdown, or moving silhouettes) that casts dynamic ambient light across the room.

Audience: Several blocky, low-poly audience members sit in the rows ahead of you.

Visual Style:

Low-Poly Aesthetic: Use flat-shaded geometry (flatShading: true), simple blocky shapes for characters and seats, crisp silhouettes, and stylized lighting.

Lighting Contrast: Keep the theater very dark so that bright, emissive blue/white glow cones from cell phones immediately stand out against the darkness.

Gameplay & Mechanics:

The Threat: Periodically, random audience members will pull out their phones, creating a bright screen glow, a subtle phone-light beam, and a visual distraction indicator (like a small floating "!" or pulsing light).

The Action (Aim & Throw): The player controls a first-person hand holding a striped popcorn bucket at the bottom of the screen. Moving the mouse aims a subtle crosshair; clicking launches a spinning, physics-driven low-poly popcorn kernel in an arc toward the target.

Hit Detection:

Direct Hit: Hitting a distracted viewer knocks their phone away (or makes them duck down and put it away), spawns a small burst of popcorn particles, triggers a satisfying hit sound/animation, and awards points.

Wrong Target (Penalty): Hitting a viewer who is not on their phone makes them briefly look back angrily and deducts points or patience.

Immersion Meter (Loss Condition): A "Theater Vibe" or "Immersion" bar drains whenever one or more phones are actively glowing. If the bar hits zero, the movie is ruined and the game ends.

Escalation: Over time, phones appear more frequently and multiple viewers light up their screens at once. Include a rare "Golden Kernel" or rapid-fire popcorn toss if the player builds a streak.

Audio (Optional/Procedural via Web Audio API):

Add simple synthesized sounds: a soft pop/woosh for throwing popcorn, a crisp crunch/thud on a hit, a subtle annoying ping when a phone turns on, and a low rumble/projector hum.

UI & Game Loop:

Minimalist HUD: Score, Immersion Bar, and a Popcorn Ammo counter (which automatically refills slowly or instantly reloads on click/right-click).

Include a clean Start Screen overlay ("Click to Play") and a Game Over Screen displaying the final score, highest streak, and a "Play Again" button.

use models from dadestruction
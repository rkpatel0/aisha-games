# Avir's Games — Full Redesign

A complete end-to-end redesign of the two phone games for Avir (age 3), designed by his big sister Aisha. This replaces the previous spec. Rebuild from this file.

**This is a redesign, not a patch.** Rebuild the visual design, screen flow, audio system and game feel from scratch. Keep the existing template's framework and code structure; replace everything the player sees and hears.

If the template and this file disagree on code structure, follow the template. If they disagree on how anything looks, sounds or plays, follow this file.

---

## The Theme: Truck Town

Everything now lives in one world. It's a sunny little town where the trucks live. Both games, the home screen and every transition share this world, so the app feels like one toy, not two web pages.

- **Palette:** warm sky blue background, sunshine yellow, grass green, and one bold accent per truck. Soft rounded everything — no sharp corners anywhere.
- **Style:** flat, chunky, friendly shapes with thick outlines (like a board book). All art is inline SVG drawn in code — no image files, no downloads, works offline from file://.
- **Motion:** everything responds. Buttons squash when tapped, cards bounce when they land, trucks bob gently while idle. Use CSS transforms only (no layout-shifting animations).
- **Typography:** one big, round, friendly font. Text is decoration only — nothing depends on reading.

## The Home Screen: the Garage

- The screen is a garage with two big doors, each at least 40% of screen width.
- **Door 1:** shows two trucks peeking out side by side → Truck Match.
- **Door 2:** shows a truck on a winding letter-shaped road → Letter Roads.
- Tapping a door: it rolls up with a clatter, the truck honks, and the game loads. **This first tap is also the audio unlock** (see Audio System).
- A small sun in the corner is the mute button: sun = sound on, sleeping moon = muted.
- No settings, no menus, nothing else.

---

## Audio System (rebuilt — the old one didn't work)

The previous build was silent in browsers. Rebuild audio from scratch with these rules:

1. **One shared AudioContext**, created lazily. Call `audioContext.resume()` **synchronously inside the garage-door tap handler**, and immediately play a near-silent blip in that same handler to unlock audio. Never create or resume the context outside a user gesture.
2. **All sound effects are generated with the Web Audio API** — oscillators and noise, no audio files. This avoids file:// loading issues entirely and keeps the app a single self-contained page. Sounds to build:
   - **Honk:** two-tone "beep beep" (square wave, quick pitch drop) — each truck gets a slightly different pitch so the fire truck sounds bigger than the ice cream truck
   - **Card flip:** soft whoosh (filtered noise sweep)
   - **Star earned:** rising sparkle arpeggio
   - **Parade/win:** short happy fanfare
   - **Oops:** gentle descending "boop" — friendly, never a buzzer
   - **Sparkle trail:** tiny intermittent chimes while tracing
3. **Voice lines use `speechSynthesis`** with the fixes: fire one empty utterance inside the unlock tap handler, wait for `voiceschanged` before selecting a voice, pick a clear English voice, rate ~0.8. If speech is unavailable, the games must still make sense — voice is a bonus layer, never the only signal.
4. **Mute button** stops everything, persists across games, and shows its state clearly.
5. Verify honks and voice on desktop Chrome and iPhone Safari after a single tap from the garage.

---

## Game 1: Truck Match (redesigned)

### The scene
The cards are now **garage doors in a parking lot** — a grid of little closed garages, each with the same striped door. Tapping a door rolls it up to reveal the truck parked inside. This replaces abstract "cards" with something a 3-year-old instantly understands: what's behind the door?

### How it plays
1. All garage doors closed. Avir taps one — it rolls up with a clatter, the truck inside honks softly.
2. He taps a second door.
3. **Match:** both trucks honk "beep beep!", drive out of their garages, do a little loop around the screen together, and park at the top as a filled star turns yellow. Their garages stay open and empty.
4. **No match:** both trucks stay visible about 1.5 seconds, then the doors roll gently back down.
5. All stars yellow → the Truck Parade.

### The Truck Parade (upgraded)
- Every matched truck drives across the bottom of the screen in a line, bouncing to the fanfare, honking in sequence — a little rhythm, not a noise pile.
- Confetti falls. The voice says: "You did it, Avir! You found all the trucks!"
- Then one big picture button: a garage door with an arrow → next level (or replay at level 4).

### Levels (unchanged)
| Level | Pairs | Doors | Layout (portrait) |
|---|---|---|---|
| 1 | 2 | 4 | 2 × 2 |
| 2 | 3 | 6 | 2 × 3 |
| 3 | 4 | 8 | 2 × 4 |
| 4 | 6 | 12 | 3 × 4 |

Start at level 1, move up after each win, stay at level 4.

### Trucks
Dump truck, fire truck, tow truck, garbage truck, cement mixer, ice cream truck. Each has its own main color **and** silhouette, plus its own honk pitch. Draw them chunky and smiling (eyes in the windshield).

### Details to get right
- Ignore taps while two doors are open or trucks are animating.
- Tapping the same door twice is not a match.
- Shuffle every game.
- Empty garages keep their place — the grid never reflows.

---

## Game 2: Letter Roads (redesigned)

### The scene
Each letter is now a real **road through Truck Town**: gray asphalt with a dashed yellow center line, grass around it, a start flag, and a finish flag with the animal's house at the end. The letter shape is unchanged — it just looks like a place now.

### How it plays
1. The road-letter fills the screen. The truck waits at the start flag, bobbing.
2. **A ghost truck demo:** before Avir touches anything, a faint truck drives the whole letter once, showing the way. The demo replays if he does nothing for ~8 seconds.
3. Avir puts his finger on the truck and drives. The truck leaves a sparkle trail with tiny chimes.
4. The dashed center line **fills in with color behind him** as he goes, so progress is visible on the road itself.
5. At each stroke's end the truck hops to the next start flag with a little "boing."
6. Letter done → the truck honks, drives to the house, and the animal pops out and does its thing. Voice: "C! Cat! Meow!"

### Slipping off the road
- The truck stops and waits. A soft "boop," and the truck looks back over its shoulder (headlight eyes blink).
- Cheerful "Oops, try again!" — at most once every few seconds.
- Progress is never erased. He resumes from the truck.

### Letter order
His name first: **A, V, I, R** — then all four shown together: "Avir! That's your name!" with confetti. Then C, D, then the rest of the alphabet. A simple picture strip at the bottom shows which letters he's finished (each shows its animal).

### Animals (unchanged)
| Letter | Animal | What it does |
|---|---|---|
| A | Alligator | Snaps: "chomp chomp!" |
| V | Vulture | Flaps: "whoosh!" |
| I | Iguana | Tongue out: "blep!" |
| R | Rabbit | Hops: "boing boing!" |
| C | Cat | "Meow!" |
| D | Dog | "Woof!" |

### Strokes (unchanged — 100×100 grid, (0,0) top left)
| Letter | Strokes |
|---|---|
| A | 1. (50,10)→(15,90). 2. (50,10)→(85,90). 3. (28,60)→(72,60) |
| V | 1. (15,10)→(50,90)→(85,10) |
| I | 1. (50,10)→(50,90). 2. (30,10)→(70,10). 3. (30,90)→(70,90) |
| R | 1. (25,10)→(25,90). 2. (25,10), curve right through (75,30), back to (25,50). 3. (25,50)→(80,90) |
| C | 1. (80,25), curve up-left through (15,50), around to (80,75) |
| D | 1. (25,10)→(25,90). 2. (25,10), curve right through (85,50), back to (25,90) |

### Details to get right
- Road at least 70 px wide; accept a finger up to ~50 px from center line.
- Snap the truck to the nearest point on the road **just ahead** — never across to another stroke where lines cross.
- Lifting a finger keeps progress; resume from the truck.
- A stroke counts as done at ~90%.
- Draw the truck slightly ahead of the finger so the finger doesn't hide it.

---

## Rules for everything (unchanged and non-negotiable)

- **He can't read.** Pictures, voice and sound carry all meaning.
- **One finger.** Ignore extra touches like a resting palm.
- **Big targets.** Nothing tappable under 80 px, with clear gaps.
- **No losing.** No timers, lives, falling scores, buzzers or sad sounds.
- **Phone first.** One screen, portrait, no scrolling. Disable page scroll, pinch zoom and text selection in the play area.
- **Safe.** No ads, links, accounts or data collection.
- **Original art only.** No characters from shows or toys.

## Done when

- [ ] Garage home screen: each door opens its game with one tap, and that tap unlocks audio.
- [ ] Honks, sparkles and voice all work on desktop Chrome and iPhone Safari after one tap. Mute works and persists.
- [ ] All sounds are generated in code — zero audio files.
- [ ] Truck Match: matches honk, trucks loop and park, stars fill; parade with rhythm honks only when all stars are yellow; fast tapping never breaks it.
- [ ] Letter Roads: ghost-truck demo plays; A, V, I, R, C, D traceable by finger on a real phone; road fills in behind the truck; slipping never erases progress.
- [ ] Both games visibly live in the same Truck Town world — shared palette, shapes and motion.
- [ ] No scroll or zoom during play.
- [ ] A 3-year-old can play with no one reading to him.

---

## Build notes (not part of the brief)

- There was no earlier Avir build in this repo, so "the existing template" was read
  as this project's framework: `core/` + the `new-game` layout. Truck Town is one
  game folder with three screens on a single page (garage, Truck Match, Letter
  Roads) so the audio unlocked by the garage-door tap survives into the games.
- No shared `AG.shell` header: the brief allows nothing on screen but the doors
  and the sun. A small garage button (top left, in the games only) goes back to
  the Garage. Mute uses the shared `AG.audio` flag, so it carries across every game.
- Letters after D, and their animals, are our own additions in the same style.

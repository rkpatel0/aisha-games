# Rainbow Ribbons — brief

Asked for by Aisha's dad, with a photo of a felt toy: a stitched ring with
coloured dots on it and inside it, and a ribbon being pulled from one dot.

## What was asked for

- "Can we add a game to Aisha game like this w different levels - you have to
  connect the two colored dots wo lines crossing".

## What was chosen where the brief was open

- **Name and look:** Rainbow Ribbons. A round sewing hoop with cloth in it;
  the dots are buttons with little faces that smile once they are tied; the
  lines are stitched ribbons. Our own drawing, all in code (SVG), no pictures.
- **How you play:** put a finger on a button and pull. The ribbon follows the
  finger freely (no grid), slides round things in its way, and ties itself when
  it reaches the button of the same colour. Pull from either end. Go back along
  a ribbon to rub some of it out; let go and it waits with a pulsing end you
  can pick up again; pull from a button again to redo that ribbon.
- **What is in the way:** other ribbons, other buttons, the hoop itself, and on
  a few levels a ball of yarn. Buttons that sit **on the hoop** cannot be passed
  behind — that is what turns it into a puzzle.
- **No fail state:** a ribbon that cannot go somewhere just stops, with a soft
  sound and a wiggle from whatever is in the way. Nothing is ever lost.
- **Helpers:** Undo (one pull back), Start over, and 💡 Hint — a dotted line
  for one untied colour, taken from a known answer; a ribbon lying across that
  line is lifted off so the hint always works.
- **Levels:** 60, opened one at a time. 1–3 two ribbons, 4–7 three (one with
  yarn), 8–14 four, 15–22 five (two with yarn), 23–31 six (three with yarn,
  one of them with two balls), 32–60 seven (seven with yarn; 41–60 wind
  further than 32–40). Levels 1–8 were
  drawn by hand to teach one idea each; the rest were picked from random
  boards for needing the most going-around.
- **Later ask, "Add more levels to the ribbons game":** levels 26–40 were
  added, with red as the seventh ribbon colour.
- **Later ask, "More":** levels 41–60 were added, all seven ribbons, chosen
  for longer ways round, five with a ball of yarn. Seven stays the most:
  an eighth pair would crowd the hoop on a phone.
- **Every level is proven solvable:** `node tools/solve.js` finds a real set of
  ribbons for each level with extra elbow room, using the same `rules.js` the
  game uses, and writes them to `hints.js`. It refuses to write if any level
  has no answer, or names a colour the game does not have. `node tools/solve.js
  --check` re-checks the saved answers.
- **Progress** is remembered under `aisha-games:rainbow-ribbons`.

## Files

- `rules.js` — the board and "may a ribbon go here?" (shared by game and tools)
- `levels.js` — the 60 levels, in a compact form explained at the top
- `hints.js` — GENERATED answers; do not edit by hand
- `game.js`, `game.css`, `index.html` — the game
- `tools/solve.js` — proves levels, writes hints, `--gen` invents new boards
- `tools/play-test.js` — plays every level with pretend fingers in jsdom
  (`npm install jsdom` somewhere on `NODE_PATH`; not needed to play)

## Checks

- `window.__ribbonsProbe` (with `#dev` in the address, or `AISHA_DEV=1` in the
  Mac app): `level()`, `tied()`, `pairs()`, `won()`, `ribbons()`, `start(n)`,
  `answer()`, `progress()`.
- With `#dev`, adding `?level=32` before it opens that level straight away
  for a look (it unlocks nothing).

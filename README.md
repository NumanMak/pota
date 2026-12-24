# Full Court

Pixel-art NBA trivia in English and Turkish (TR / EN on the home screen). Open `index.html` to play; there is nothing to install.

- 341 questions, 7 shots per game, 24 seconds each. Wrong guesses are free.
- The rarer the answer, the more it scores.
- Every make moves you back: layup, free throw, mid-range, corner three, deep three, half court, full court. Rare answers (70+) move you back two spots, and longer shots multiply the points up to x3.

| File | What it does |
| --- | --- |
| `questions.js` | Question bank, generated from Wikipedia (December 2026) |
| `tr.js` | Turkish texts and question translations |
| `match.js` | Accepts nicknames, surnames and small typos |
| `court.js` | Draws the arena, court, hoop and players |
| `game.js` | Selection screen, scoring, shot scenes, results |
| `tools/build.js` | Rebuilds `questions.js` when rosters and records change |

After changing questions, run `node check.js`.

A fan-made game, not affiliated with the NBA, its teams or its players.

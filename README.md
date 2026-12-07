[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/mixia666/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/mixia666/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[Play on make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600)
# Golden Boot Derby

A tiny, complete 5-a-side soccer game for the make.fun bounty
**“Make the best soccer game”** (`best-soccer-game-20261207-1600`).

Open `game/index.html` in desktop Chrome (or any static server) and play —
no build step, no network requests, no assets: everything is drawn and
synthesized in code.

## The match

**Crimson Comets** (red, you) vs **Azure Aces** (blue). A 2-minute match on a
full marked pitch: two goals with nets, centre circle, penalty areas, and a
crowd in the stands on all four sides.

- **Move** — WASD / arrow keys. You always drive the outfield Comet nearest
  the ball (gold ring + arrow); the rest of your team is driven by the AI.
- **Sprint** — hold Shift. Sprinting drains stamina; tired legs run slower
  and a stamina bar appears under a tired player.
- **Pass** — X. The ball is threaded to the best-placed team-mate, with a
  lead on their run.
- **Shoot** — hold Space and release: the longer you hold, the harder the
  strike — and the higher it rises. Click anywhere to shoot toward the mouse.
- **AI** — opponents press the ball, spread out when they have it, shoot
  when they are close, and the goalkeepers shuffle along the line and dive
  when a shot comes in hot.
- **Goals** — a goal stops play for a celebration: a GOAL! banner, confetti,
  the crowd jumping, a synthesized cheer and a little goal jingle. Then a
  kick-off, and play resumes.
- **Full time** — the clock runs 00:00 → 02:00, the whistle blows three
  times, and the result screen offers a rematch (R or click).
- **Sound** — every sound is synthesized with WebAudio (whistles, boot
  thumps, crowd noise). M mutes.

## Files

```
game/
  index.html        the page (canvas + HUD shell)
  src/
    main.js         bootstrap, loop, input, match state machine
    pitch.js        pitch dimensions, lines, goals, drawing
    ball.js         ball physics, dribbling, kicks, rising shots
    team.js         players, stamina, formations, opponent AI
    audio.js        WebAudio-synthesized sounds (no audio files)
    crowd.js        the stands and goal confetti
    hud.js          scoreboard, clock, banners, title / full-time screens
screenshots/       3 real renders of the game running in a browser
main.ts             hands game/ + screenshots/ to /output with a dossier
vendor/
  makefun-game.ts   the kit's dossier library, unchanged
```

## Screenshot scenes

The game accepts a `?demo=` query for its screenshot moments — the same
code path as playing, just skipping the title screen:

- `?demo=kickoff` — kick-off, 00:00
- `?demo=play` — a live passage, Comets pushing up the right wing
- `?demo=goal` — a goal just scored, crowd roaring, confetti falling
- `?demo=end` — the full-time screen

## License

MIT — see `LICENSE`.

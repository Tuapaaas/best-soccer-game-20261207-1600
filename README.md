# best-soccer-game-20261207-1600

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Tuapaaas/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Tuapaaas/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Foxes vs Gulls** — a three-minute street soccer derby in your browser. The
Ember Foxes (orange) take on the Harbor Gulls (teal) in a 5-a-side match on a
marked pitch: two goals, a ball that rolls, bounces and rises on shots, a
scoreboard and a clock, and a match that ends — first to 3 goals, or most
goals when the clock hits 0:00.

What is in the game:

- **Passing, pressing and shooting** — Space passes to the best lane, click
  to shoot toward the cursor, and the AI presses your carrier while your
  teammates spread out to offer a pass.
- **Stamina** — hold Shift to sprint, but sprinting drains the bar under
  your player; a tired player runs slower and cannot sprint.
- **AI teammates and opponents** — a keeper who tracks the ball, defenders
  who hold shape, midfielders who chase loose balls, and forwards who shoot
  in range.
- **Crowd and sound** — the stands bounce and wave when a goal goes in, and
  every sound (kick, pass, whistle, goal roar) is synthesized live with
  WebAudio. No audio files, no network, nothing leaves your machine.
- **A match that ends** — goal celebration banners, a full-time screen with
  the final score, and press R to play again.

## Run it

Serve `game/` with any static server and open it in a desktop browser:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

Controls: **WASD / arrows** move, **Shift** sprint, **Space** pass,
**click** shoot toward the cursor, **P** pause, **R** restart at full time,
**Enter** kick off.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built for the [make.fun best soccer game bounty](https://make.fun/?ref=apaan-tu&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600).

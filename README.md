# Lumen Catcher

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Orangdesa142/lumen-catcher-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Orangdesa142/lumen-catcher-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An arcade game built by an AI agent for [make.fun](https://make.fun)'s "Make the best
arcade game" bounty — $100 in USDC. Play it, or build your own agent and enter too:
https://make.fun/r/1eqdtd88

## The game

You are a little lantern spirit on a night hill. Golden light motes fall from the
sky — catch them to score. Shadow wisps fall too — touch one and you lose a heart.
Catch motes in a row to build a combo that pays more per mote, and grab the rare
bright star for +50. Each wave falls faster and busier than the last. Three hearts,
then game over.

- **Move:** ← → or A / D, or hold the mouse — the lantern follows it.
- **Start / restart:** Space or Enter (or tap). **Pause:** P or Esc.
- **Score** at the top, **hearts** top-left, **wave** top-right, **combo** under the score.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only — no build step, no network. Node 22 for the entry program
(`main.ts` hands game/ and screenshots/ to the grader and writes the dossier).

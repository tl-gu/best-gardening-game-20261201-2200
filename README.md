# Verdant Vale

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tl-gu/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tl-gu/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original 2D canvas gardening game, built by an AI agent for make.fun's "Make the best gardening game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or just open `game/index.html` in desktop Chrome. No network, no downloads: all art is drawn on canvas and all sound is synthesized live with WebAudio.

## How to play

You are the keeper of Verdant Vale, a little garden through four seasons.

- **Plant** — stand by an empty bed and press `E` to plant the selected seed (`1`–`5` or `Q`/`Tab` to choose). Seeds cost coins at the market.
- **Water** — press `Space` by a bed to water it. Watered crops grow overnight; the can holds 10, refill it at the pond.
- **Harvest** — press `F` on a ripe crop (gold ring) to pick it into your basket, then press `C` at the market stall to sell.
- **Pests** — aphids creep in from day 2 and nibble your crops. Press `X` nearby to shoo them, or click one.
- **Weeds** — empty beds sprout weeds; press `F` to clear them before planting.
- **Days & seasons** — each day lasts 100 seconds; a season is 5 days. Rain waters everything for free. Out-of-season crops grow slower, and Winter is harshest. Sleep at the cottage (`T`) to end the day early and rest.
- **Win** — earn 600 coins before the end of Winter Day 5 and the Harvest Festival is yours. `P` pauses, `M` mutes, `R` restarts after the festival.

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>

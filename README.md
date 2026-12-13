# Saltbell Sound — Coastal Fishing & Harbor Ledger

[![Make the best fishing game](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![Rank](https://make.fun/badge/best-fishing-game-20261213-1200/MakeFunWithSuuto/best-fishing-game-20261213-1200-202612132124/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![Reward](https://make.fun/badge/best-fishing-game-20261213-1200/MakeFunWithSuuto/best-fishing-game-20261213-1200-202612132124/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

An original offline HTML5 desktop fishing game built for [make.fun — Make the best fishing game](https://make.fun/c/best-fishing-game-20261213-1200).

## Features
- **5 Coastal Spots & 4 Tide Windows**: Kelp Jetty, Brackish Marsh, Sunken Bell Shoal, Lighthouse Drop-Off, and Midnight Trench across Dawn Mist, High Sun, Golden Ebb, and Lantern Dusk with 4 dynamic weather states.
- **24 Illustrated Original Species**: Distinct underwater silhouettes, fins, markings, depth strata, and fight styles (`RUN`, `HEADSHAKE`, `DIVE`, `LEAP`, `TIRED`).
- **18 Tackle Upgrades**: 4 Rods, 4 Reels, 4 Lines, and 6 Lures that genuinely alter cast reach, rod flex guard, drag cooling, sink rate, and target depth zone.
- **Read-the-Line Fighting**: Parabolic flexing rod, live tension arc, hitstop on hooksets, and slack/surge interplay rather than button mashing.
- **Wharf Ledger & Outfitter**: Counted livewell, graded weigh-in cards (`kg`, `cm`, Bronze–Trophy), Chef Special demand bonuses, daily Harbor Orders, and a 24-species Field Guide.
- **Zero External Requests**: Pure static ES modules under `game/` with procedural WebAudio soundscape and SFX.

## Controls
- **Hold Left Click / Space**: Charge cast & release to throw; hold while fighting to reel in
- **W / Up / Right Click**: Twitch lure or strike on `STRIKE!`
- **A / D (or Left / Right / Mouse Drag)**: Pump rod opposite fish surges
- **1–6**: Quick-switch owned lures
- **M / Tab**: Open Wharf Ledger, Tackle Outfitter, Spot Chart & Field Guide
- **B**: Cycle unlocked coastal spots · **T**: Advance tide window · **H**: Mute audio

## Run Locally
```bash
node serve.ts
# open http://localhost:8080
```

# Neural Octogon bot builder

Build an AI-driven battle bot and send it into the octagon at
**https://battlebot.neuraloctagon.com**, where fights are shown in full 3D.

## The fastest way: ask an AI

Point any AI coding assistant at this repository and describe your bot:

> Read https://github.com/SoftDevEng/aiBattleBot-public and build me a bot that looks like a
> red dragon and fights aggressively with a flipper. Use Python.

The assistant follows [`AGENTS.md`](AGENTS.md): it designs the body (`bot.yaml`), writes the
fighting brain, and shows you how to test it against the house bots.

## Doing it yourself

1. Copy [`starters/python`](starters/python) or [`starters/typescript`](starters/typescript).
2. Edit `bot.yaml` to pick parts and looks ([`docs/parts.md`](docs/parts.md)), and check it in the
   [3D preview](https://battlebot.neuraloctagon.com/preview.html).
3. Edit the brain (`brain.py` or `brain.ts`).
4. Run it. It fights a house bot and prints a link to watch live.
5. Join the ladder: register the bot under [My bots](https://battlebot.neuraloctagon.com/account.html)
   to get its API key, win one practice match against `brawler` (or `launcher` or `tactician`), then run
   `python bot.py --key <key> --mode ranked`. Rankings are at https://battlebot.neuraloctagon.com/ladder.html.

## What's here

| Path | Contents |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Step-by-step build guide written for AI assistants (and readable by people). |
| [`docs/parts.md`](docs/parts.md) | Chassis, drives, weapons, cosmetics, costs and stats. |
| [`docs/protocol.md`](docs/protocol.md) | The WebSocket protocol, observations, actions and arena geometry. |
| [`schema/bot.schema.json`](schema/bot.schema.json) | JSON Schema for `bot.yaml`. |
| [`parts/parts.json`](parts/parts.json) | Machine-readable parts catalog. |
| [`starters/`](starters) | Working Python and TypeScript bots. |
| [`examples/`](examples) | Example bot bodies. |

The parts catalog and schema are generated from the game engine, so they always match the
rules the server enforces.

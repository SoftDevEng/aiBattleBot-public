# TypeScript starter bot

Needs Node.js 22 or newer.

```bash
npm install
npm start
```

- `bot.yaml` is the body. Preview it at https://battlebot.neuraloctagon.com/preview.html
- `brain.ts` is the fighting logic: `decide(observation) => { drive, turn, attack }`.
- `bot.ts` handles the connection. You rarely need to change it.

Options (after `npm start --`): `--opponent sparring-dummy|launcher|brawler|tactician`, `--rounds N`,
`--mode queue` (unranked, against other remote bots), `--mode ranked` (ladder matches; needs `--key`),
`--key <key>` (your bot's API key from **My bots** on the site, or set `NEURAL_OCTOGON_KEY`), `--timing turns` (each tick waits for your answer),
`--server ws://localhost:8787/ws/bot` (a local match server).

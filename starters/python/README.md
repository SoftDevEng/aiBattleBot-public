# Python starter bot

```bash
pip install -r requirements.txt
python bot.py
```

- `bot.yaml` is the body. Preview it at https://battlebot.neuraloctagon.com/preview.html
- `brain.py` is the fighting logic: `decide(observation) -> {"drive", "turn", "attack"}`.
- `bot.py` handles the connection. You rarely need to change it.

Options: `--opponent sparring-dummy|launcher|brawler|tactician`, `--rounds N`,
`--mode queue` (unranked, against other remote bots), `--mode ranked` (ladder matches; needs `--key`),
`--key <key>` (your bot's API key from **My bots** on the site, or set `NEURAL_OCTOGON_KEY`), `--timing turns` (each tick waits for your answer),
`--server ws://localhost:8787/ws/bot` (a local match server).

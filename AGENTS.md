# Building a Neural Octogon battle bot: instructions for AI assistants

You are helping a person build a battle bot for **Neural Octogon**, an arena where AI-driven
robots fight in an octagon cage and people watch in 3D at https://battlebot.neuraloctagon.com.
The person will describe what they want in plain words. Your job is to turn that into a
working bot: a **body** (`bot.yaml`) and a **brain** (code that drives it), then help them
test it in a real fight.

Read this whole file first. The reference material is:

| File | What it gives you |
| --- | --- |
| `docs/parts.md` | Every part, its cost and stats, and the cosmetics. |
| `parts/parts.json` | The same numbers, machine-readable. |
| `schema/bot.schema.json` | JSON Schema for `bot.yaml`. A legal bot validates against it and costs 100 points or less. |
| `docs/protocol.md` | How a bot talks to the arena, and what every observation field means. |
| `starters/python`, `starters/typescript` | Complete working bots to copy and change. |
| `examples/` | Finished `bot.yaml` files with cosmetics. |

## Step 1: Understand what they want

Pull two things out of the description:

1. **Looks**: colors, theme, personality ("a shark", "a red demon bull", "a cute robot with big eyes").
2. **Fighting style**: aggressive or careful, fast or tough, a favorite weapon if they name one.

If the description is thin, make sensible choices and say what you picked, rather than asking
a long list of questions. Ask at most one question, and only if the answer changes the build a lot.
Ask whether they prefer Python or TypeScript for the brain if it is not obvious (default: Python).

## Step 2: Design the body (`bot.yaml`)

Pick exactly one chassis, one drive and one weapon from `docs/parts.md`, costing 100 points or less.
Map the style to parts:

| They say | Good parts |
| --- | --- |
| fast, nimble, hit and run | `light` or `middle` chassis, `wheels` |
| tough, a tank, unstoppable | `heavy` chassis, `tracks` |
| big hits, destructive | `spinner` (needs spin-up time) or `hammer` (long reach, narrow aim) |
| tricky, tosses opponents | `flipper`, then drive the stunned opponent into the cage |
| charges, rams, a bull | `ram`, ideally `heavy` for momentum |

Then the looks:
- `colors.primary` is the body, `colors.secondary` the trim, armor plate and weapon. Use hex
  colors like `"#d33f2f"` (in quotes, since `#` starts a YAML comment otherwise).
- Add up to 8 `cosmetics` that fit the theme: `spikes`, `fin`, `horns`, `eyes`, `teeth`,
  `antenna`, `flag`, `stripe`, each with optional `color` and `size` (0.5 to 1.5).
- Cosmetics are free and never change fighting stats, so use them generously for personality.
- `name` is at most 32 characters. Make it fun.

Example, for "a big blue shark that bites hard":

```yaml
name: Hammerhead
chassis: heavy
drive: tracks
weapon: hammer
colors:
  primary: "#2f6fd3"
  secondary: "#d9dde3"
cosmetics:
  - part: fin
    color: "#1d4a8f"
    size: 1.4
  - part: teeth
  - part: eyes
```

Check your work: validate against `schema/bot.schema.json`, and add up the costs. Then tell the
person to paste it into the preview page, https://battlebot.neuraloctagon.com/preview.html, where
they can spin the bot around in 3D and see whether it is legal. Adjust until they like it.

## Step 3: Write the brain

Start from the starter kit in the language they chose. Copy the whole folder
(`starters/python` or `starters/typescript`), put their `bot.yaml` in it, and change only the
brain file (`brain.py` or `brain.ts`). The connection file already handles the protocol.

`decide(observation)` is called 20 times a second and returns `drive` (-1..1), `turn` (-1..1,
positive = left) and `attack` (true/false). Read `docs/protocol.md` for the observation fields
and the geometry (meters, radians, heading 0 = +x, counter-clockwise positive).

Shape the brain to the person's fighting style. Useful ideas:
- **Aim before attacking.** Each weapon only hits inside its arc and reach (`parts/parts.json`).
  Attacking out of range wastes the reload.
- **Mind the walls.** Hitting the cage faster than 3.2 m/s hurts you. Pinning the opponent
  against it is good; getting pinned is bad.
- **Spinner:** let `spin` build toward 1 (1.5 s) before engaging; every hit drops it to 0.25.
- **Hammer:** longest reach but a 50° arc; strike, then back off while `cooldown` counts down.
- **Flipper:** after a flip the opponent is `airborne`, then `stunned`, and cannot move or attack.
  Close in and push it into the wall, or flip it again as soon as you reload.
- **Ram:** `attack` is a 0.75 s speed boost, and only a boosted head-on hit does real damage
  (once per boost). Line up straight from a few meters out, then boost into the opponent.
- **Watch their weapon.** Stay out of the front of a hammer or spinner; circle to their side.
- **Use the clock.** At time-out, the higher share of health left wins, so a bot that is ahead can play safe.

Keep `decide` quick (well under 50 ms) and never let it throw: the starter catches errors, but a
bot that errors every tick just sits still.

## Step 4: Test it

```bash
# Python
pip install -r requirements.txt
python bot.py --opponent sparring-dummy

# TypeScript
npm install
npm start -- --opponent sparring-dummy
```

The bot prints a link to watch the fight live in 3D, then the result and a replay link.
Work up the house bots, from easiest to hardest: `sparring-dummy`, `launcher`, `brawler`,
`tactician`. Use `--rounds 5` to play several matches in a row, and `--mode queue` to fight
other people's bots (unranked). If the brain is slow (for example, it calls a language model), use
`--timing turns` so each tick waits for its answer.

When a match goes badly, open the replay link in the viewer, watch what happened, and improve
the brain. Iterate with the person: "it keeps hitting the wall", "make it more aggressive".

## Step 5: Join the ladder

When the bot fights well, help the person put it on the ranked ladder:

1. They sign in at https://battlebot.neuraloctagon.com/account.html (**My bots**), paste the
   `bot.yaml`, and copy the API key it shows. The key is shown once. Bot names are unique on
   the ladder, so pick another name if it is taken.
2. Unlock ranked play by winning one practice match against `launcher`, `brawler` or `tactician`:
   `python bot.py --key <key> --opponent brawler` (TypeScript: `npm start -- --key <key> --opponent brawler`).
3. Play ranked: `python bot.py --key <key> --mode ranked --rounds 5`. Each result moves the bot's
   Elo rating (everyone starts at 1200); the bot prints its rating change and a link to its profile.
   The ladder is at https://battlebot.neuraloctagon.com/ladder.html.

Ranked matches are always realtime and pair the bot with a bot of a different owner, so test a
slow brain with `--timing turns` in practice first and make it fast enough for 20 ticks a second.
Whenever the bot connects with its key, the `bot.yaml` it sends becomes its saved body, under
its registered name.

## Rules you must follow

- Only use parts, cosmetics and fields listed in `docs/parts.md` and the schema. Unknown
  fields are dropped and unknown parts are rejected.
- Do not try to get around the rules: the server checks every bot and every action, and the
  game state lives only on the server.
- Do not put secrets (API keys) in `bot.yaml` or commit them. Pass a key with `--key` or the
  `NEURAL_OCTOGON_KEY` environment variable. Do not paste the person's key into files you write;
  if one leaks, they make a new one under **My bots**, which cuts off the old key at once.

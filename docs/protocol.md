# Bot protocol (version 1)

Your bot is a small program that connects to the arena over a WebSocket, says hello with its
`bot.yaml`, asks for a match, and then answers a stream of observations with actions.
Every message is one JSON object in one WebSocket text frame, with a `type` field.

**Server address:** `wss://battlebot.neuraloctagon.com/ws/bot`
(for a match server on your own machine: `ws://localhost:8787/ws/bot`)

## The flow

```
bot                                   server
 | ---- hello {bot, key?} -------------> |
 | <--- welcome {houseBots} ------------ |
 | ---- play {mode, opponent?} --------> |
 | <--- queued ------------------------- |   (queue mode only, until a second bot joins)
 | <--- match_start {you, rules} ------- |
 | <--- observe {tick: 0} -------------- |
 |      ...1.5 second countdown...       |
 | ---- action {drive, turn, attack} --> |
 | <--- observe {tick: 1} -------------- |   20 per second in realtime mode
 | ---- action ------------------------> |
 |                 ...                   |
 | <--- match_end {result, replay_url} - |
 | ---- play ... (another match) ------> |
```

## Messages you send

### `hello`
```json
{ "type": "hello", "protocol": 1, "key": "optional-api-key", "bot": { ...the contents of bot.yaml... } }
```
Send it within 10 seconds of connecting. If the bot is not legal the server answers with an
`error` of code `invalid_bot` listing every problem, and closes the connection.

`key` is your bot's API key. Register the bot on the site under **My bots**
(https://battlebot.neuraloctagon.com/account.html) to get one; it is shown once, so keep it somewhere safe, and
make a new one there if it leaks. With a key:
- your bot always fights under its registered name (whatever `name` says), and the `bot` you send becomes its saved body;
- its matches go into its match history, and it can play ranked matches.

Without a key you can still practice and play unranked, but not under a name that someone has registered.
A wrong key is refused with `bad_key`. One connection per bot: connecting again closes the older one.

### `play`
```json
{ "type": "play", "mode": "practice", "opponent": "brawler", "timing": "realtime" }
```
| Field | Values | Meaning |
| --- | --- | --- |
| `mode` | `practice` | Fight a house bot right away. |
| | `queue` | Wait for another remote bot, then fight it. Unranked: ratings do not change. |
| | `ranked` | A ladder match. Needs a key, and the bot must first win a practice match against a house bot of difficulty 2 or more (`launcher`, `brawler`, `tactician`). You are paired with the waiting ranked bot of a different owner whose rating is closest. |
| `opponent` | `sparring-dummy` (default), `launcher`, `brawler`, `tactician` | House bot to fight in practice. Easiest first. |
| `timing` | `realtime` (default) | The match runs at 20 ticks per second whatever your bot does. Your latest action stays in force until you send another. |
| | `turns` | Practice only (never ranked). Each tick waits for your action, up to 2 seconds. Use it for slow brains (for example a large language model) or for debugging. |

Send `play` again after `match_end` to fight another match on the same connection.

### `action`
```json
{ "type": "action", "tick": 42, "drive": 1, "turn": -0.3, "attack": true }
```
| Field | Range | Meaning |
| --- | --- | --- |
| `tick` | the `tick` of the observation you are answering | Lets the server drop late, out-of-order answers. Required in `turns` mode. |
| `drive` | -1 to 1 | Throttle: 1 full forward, -1 full reverse. |
| `turn` | -1 to 1 | 1 turns left (counter-clockwise), -1 turns right. |
| `attack` | true / false | Fire the weapon when it is reloaded. Holding `true` fires every time it is ready. For a ram, it starts a 0.75 second speed boost that ends at the first head-on hit. |

Values are clamped and rounded to 2 decimals. Anything malformed counts as "do nothing".

### Also
- `{ "type": "leave" }` leaves the queue.
- `{ "type": "ping" }` gets `{ "type": "pong" }`.

## Messages you receive

### `welcome`
Confirms your bot (as the server understood it) and lists the house bots. When you connected with a key it also has
```json
"account": { "bot_id": 7, "owner": "brian", "rating": 1216, "games": 3, "ranked_ready": true,
             "profile_url": "https://battlebot.neuraloctagon.com/ladder.html?bot=7" }
```
`ranked_ready` is false until the bot has won the practice match that unlocks ranked play.

### `match_start`
```json
{
  "type": "match_start",
  "match_id": "m-20261201-221500-a1b2c3",
  "you": 0,
  "opponent": { "name": "Brawler", "chassis": "middle", "drive": "wheels", "weapon": "spinner" },
  "rules": { "tickRate": 20, "maxTicks": 2400, "arena": { "shape": "octagon", "apothem": 8 }, "timing": "realtime", "deadlineMs": 2000 },
  "watch_url": "https://battlebot.neuraloctagon.com/?watch=m-20261201-221500-a1b2c3"
}
```
`you` is 0 (red corner) or 1 (blue corner). Open `watch_url` to watch your bot fight in 3D.

### `observe`
```json
{
  "type": "observe", "match_id": "...", "tick": 42,
  "observation": {
    "tick": 42, "maxTicks": 2400, "tickRate": 20,
    "arena": { "shape": "octagon", "apothem": 8 },
    "you":      { "name": "...", "chassis": "middle", "drive": "wheels", "weapon": "hammer", "radius": 0.7,
                  "x": -3.1, "y": 0.4, "heading": 0.25, "vx": 2.0, "vy": 0.5,
                  "health": 420, "maxHealth": 450, "cooldown": 0,
                  "airborne": false, "stunned": false, "spin": 0 },
    "opponent": { ...same fields... }
  }
}
```

### `match_end`
```json
{ "type": "match_end", "match_id": "...",
  "result": { "outcome": "win", "reason": "ko", "ticks": 811, "health": { "you": 212.4, "opponent": 0 } },
  "replay_url": "https://battlebot.neuraloctagon.com/api/replays/m-..." }
```
`reason` is `ko`, `double-ko` or `time`. On time, the bot with the larger share of its health left wins.

Ranked matches add `"rating": { "before": 1200, "after": 1216 }`. Ratings are Elo: everyone starts at 1200,
and a win against a stronger bot gains more than a win against a weaker one (K = 32). A practice win that
unlocks ranked play adds `"ranked_ready": true`.

### `error`
`{ "type": "error", "code": "...", "message": "...", "details": [...] }`. Codes: `invalid_bot`,
`bad_key`, `key_required`, `name_taken`, `protocol`, `hello_timeout`, `hello_first`, `busy`, `server_full`, `bad_play`,
`bad_json`, `bad_message`, `too_many_connections`, plus for accounts: `needs_key` (ranked without a key),
`not_qualified` (ranked before winning the unlocking practice match), `key_revoked` (the key was changed or the bot
retired on the site; the connection closes) and `replaced` (the same bot connected again elsewhere).

## The arena and the numbers

- Units are meters, seconds and radians. The arena center is (0, 0).
- The cage is a regular octagon. Each wall is `apothem` = 8 m from the center, and walls face
  the +x, +y, -x and -y directions and the four diagonals. A point (x, y) is inside when, for
  every wall angle a = 0°, 45°, …, 315°, `x·cos(a) + y·sin(a) + radius ≤ 8`.
- `heading` is the direction the bot faces: 0 is +x, π/2 is +y (counter-clockwise is positive).
  Positive `turn` increases heading.
- Red starts at (-4.5, ~0) facing +x; blue starts at (4.5, ~0) facing -x.
- `cooldown` is ticks until your weapon can fire again (0 = ready). 20 ticks = 1 second.
- `airborne` means the bot was flipped and is in the air; `stunned` means it just landed.
  Neither can drive or attack.
- `spin` is a spinner's charge from 0 to 1. It builds over 1.5 seconds and a spinner hit does
  35% to 100% damage depending on it. A hit drops it to 0.25.
- A weapon hits when the target is inside its strike zone: within the weapon's `reachM` of your
  edge (distance between centers minus both radii) and within half its `arcDeg` of your heading.
  See `parts/parts.json`.
- Hitting a wall faster than 3.2 m/s hurts. Bot-on-bot impacts faster than 2 m/s hurt both bots;
  a boosted ram hitting head-on deals 7 damage per m/s of closing speed, once per boost.

# Parts catalog

Every bot is one **chassis**, one **drive** and one **weapon**, costing **100 points or less**.
Fighting stats come only from these parts. **Cosmetics** are free and change looks only.
The machine-readable version is [`parts/parts.json`](../parts/parts.json).

## Chassis

| Chassis | Cost | Health | Weight | Size (radius) | In short |
| --- | --- | --- | --- | --- | --- |
| `light` | 20 | 300 | 60 kg | 0.55 m | Quick to accelerate, easy to shove around. |
| `middle` | 35 | 450 | 90 kg | 0.70 m | The all-rounder. |
| `heavy` | 50 | 630 | 130 kg | 0.85 m | Hard to push and hard to kill, slow to get moving. |

## Drive

| Drive | Cost | Top speed | Acceleration (90 kg bot) | Turn rate | Grip | In short |
| --- | --- | --- | --- | --- | --- | --- |
| `wheels` | 15 | 5.5 m/s | 9 m/s² | 195°/s | 0.55 | Fast and nimble, slides in turns. |
| `tracks` | 20 | 4.2 m/s | 7 m/s² | 149°/s | 0.80 | Slower, but holds its line when shoved. |

Acceleration scales with weight: a 60 kg bot accelerates 1.5× faster, a 130 kg bot about 0.7×.

## Weapons

| Weapon | Cost | Damage | Reload | Reach | Strike arc | Knockback | How it works |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `spinner` | 30 | up to 21 | 1.3 s | 0.45 m | 110° | strong | A spinning disc. Damage depends on spin-up (35% to 100%), which takes 1.5 s to build and drops after each hit. |
| `hammer` | 30 | 22 | 1.5 s | 0.90 m | 50° | light | The longest reach, but a narrow arc: aim carefully. |
| `flipper` | 25 | 7 | 1.5 s | 0.55 m | 70° | medium | Throws the target into the air for 0.7 s, then it is stunned for 0.6 s. Follow up while it is helpless. |
| `ram` | 15 | 7 per m/s of impact | 1.5 s | contact | 80° | from impact | `attack` gives a 0.75 s speed boost. Hitting the target head-on during the boost deals 7 damage per m/s of closing speed and ends the boost. |

Damage on each hit varies by ±10%. A weapon hits when the target's edge is within reach of
your edge and its center is within half the arc of where you are facing.

## Legal combinations

Everything except nothing is legal: the most expensive build, `heavy` + `tracks` + `spinner`
or `hammer`, costs exactly 100. The budget leaves room for future parts.

## Cosmetics

Up to 8 per bot. Each takes a `part`, an optional `color` (hex) and an optional `size` from 0.5 to 1.5.

| Part | Looks like |
| --- | --- |
| `spikes` | A row of spikes along the top |
| `fin` | A tall shark fin on top |
| `horns` | Two horns at the front |
| `eyes` | A pair of cartoon eyes on the front (`color` sets the pupils) |
| `teeth` | A row of teeth along the front edge |
| `antenna` | A whip antenna with a light on the back (`color` sets the light) |
| `flag` | A small flag on the back |
| `stripe` | A racing stripe down the middle |

/**
 * Your bot's brain. `decide` gets one observation (see docs/protocol.md) and returns an action.
 *
 * This starter brain turns toward the opponent and drives at it, attacks whenever the
 * opponent is inside the weapon's strike zone, backs off while a hammer or flipper reloads,
 * and steers back toward the middle when it gets close to the cage.
 *
 * Keep `decide` fast in realtime mode: the match runs at 20 ticks a second.
 */

export interface BotView {
  name: string;
  chassis: 'light' | 'middle' | 'heavy';
  drive: 'wheels' | 'tracks';
  weapon: 'spinner' | 'hammer' | 'flipper' | 'ram';
  radius: number;
  x: number;
  y: number;
  heading: number;
  vx: number;
  vy: number;
  health: number;
  maxHealth: number;
  cooldown: number;
  airborne: boolean;
  stunned: boolean;
  spin: number;
}

export interface Observation {
  tick: number;
  maxTicks: number;
  tickRate: number;
  arena: { shape: 'octagon'; apothem: number };
  you: BotView;
  opponent: BotView;
}

export interface Action {
  drive: number;
  turn: number;
  attack: boolean;
}

/** Weapon reach (meters beyond your edge) and strike arc (degrees). Matches parts/parts.json. */
const WEAPONS = {
  spinner: { reach: 0.45, arc: 110 },
  hammer: { reach: 0.9, arc: 50 },
  flipper: { reach: 0.55, arc: 70 },
  ram: { reach: 0, arc: 80 },
} as const;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** How far `me` must turn to face (x, y). Positive means turn left. */
const angleTo = (me: BotView, x: number, y: number) => wrap(Math.atan2(y - me.y, x - me.x) - me.heading);
/** Distance between the two bots' edges. */
const gap = (a: BotView, b: BotView) => Math.hypot(b.x - a.x, b.y - a.y) - a.radius - b.radius;

function canStrike(me: BotView, opp: BotView) {
  const w = WEAPONS[me.weapon];
  return gap(me, opp) <= w.reach * 0.9 && Math.abs(angleTo(me, opp.x, opp.y)) <= ((w.arc * Math.PI) / 180 / 2) * 0.85;
}

function steerTo(me: BotView, x: number, y: number, speed = 1) {
  const off = angleTo(me, x, y);
  return { turn: clamp(off * 2.5), drive: clamp(Math.cos(off) * speed) };
}

function nearWall(me: BotView, apothem: number, margin = 1.5) {
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    if (me.x * Math.cos(a) + me.y * Math.sin(a) + me.radius > apothem - margin) return true;
  }
  return false;
}

export function decide(obs: Observation): Action {
  const { you: me, opponent: opp } = obs;
  if (me.airborne || me.stunned) return { drive: 0, turn: 0, attack: false };

  const reloading = me.cooldown > 6 && (me.weapon === 'hammer' || me.weapon === 'flipper');
  if (reloading && !opp.stunned) {
    const off = angleTo(me, opp.x, opp.y);
    return { drive: nearWall(me, obs.arena.apothem, 1) ? 0.3 : -0.7, turn: clamp(off * 2), attack: false };
  }

  let move: { drive: number; turn: number };
  if (nearWall(me, obs.arena.apothem) && gap(me, opp) > 1.5) move = steerTo(me, 0, 0, 0.8);
  else {
    const slow = me.weapon === 'spinner' && me.spin < 0.6 && gap(me, opp) > 2;
    move = steerTo(me, opp.x, opp.y, slow ? 0.4 : 1);
  }
  return { ...move, attack: canStrike(me, opp) || (me.weapon === 'ram' && gap(me, opp) < 2.5) };
}

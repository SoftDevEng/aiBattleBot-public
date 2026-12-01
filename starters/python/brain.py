"""
Your bot's brain. `decide` gets one observation (see docs/protocol.md) and returns an action.

This starter brain:
  - turns toward the opponent and drives at it,
  - attacks whenever the opponent is inside the weapon's strike zone,
  - backs off while the weapon reloads (except rams and spinners, which keep pushing),
  - steers back toward the middle when it gets close to the cage.

Change anything you like. Keep `decide` fast in realtime mode: the match runs at 20 ticks a second.
"""
import math

# Weapon reach (meters beyond your edge) and strike arc (degrees). Matches parts/parts.json.
WEAPONS = {
    "spinner": {"reach": 0.45, "arc": 110},
    "hammer": {"reach": 0.90, "arc": 50},
    "flipper": {"reach": 0.55, "arc": 70},
    "ram": {"reach": 0.0, "arc": 80},
}
ARENA_APOTHEM = 8.0


def wrap(angle):
    """Wrap an angle to the range -pi..pi."""
    return math.atan2(math.sin(angle), math.cos(angle))


def angle_to(me, x, y):
    """How far (radians) `me` must turn to face the point (x, y). Positive means turn left."""
    return wrap(math.atan2(y - me["y"], x - me["x"]) - me["heading"])


def gap(me, other):
    """Distance between the two bots' edges."""
    return math.hypot(other["x"] - me["x"], other["y"] - me["y"]) - me["radius"] - other["radius"]


def can_strike(me, other):
    w = WEAPONS[me["weapon"]]
    return gap(me, other) <= w["reach"] * 0.9 and abs(angle_to(me, other["x"], other["y"])) <= math.radians(w["arc"]) / 2 * 0.85


def steer_to(me, x, y, speed=1.0):
    off = angle_to(me, x, y)
    return {"turn": max(-1.0, min(1.0, off * 2.5)), "drive": max(-1.0, min(1.0, math.cos(off) * speed))}


def near_wall(me, margin=1.5):
    """True when the bot is within `margin` meters of any wall."""
    for k in range(8):
        a = k * math.pi / 4
        if me["x"] * math.cos(a) + me["y"] * math.sin(a) + me["radius"] > ARENA_APOTHEM - margin:
            return True
    return False


def decide(obs):
    me, opp = obs["you"], obs["opponent"]
    action = {"drive": 0.0, "turn": 0.0, "attack": False}
    if me["airborne"] or me["stunned"]:
        return action  # nothing works until we land

    reloading = me["cooldown"] > 6 and me["weapon"] in ("hammer", "flipper")
    if reloading and not opp["stunned"]:
        # Reverse away while still facing the opponent, so we are ready to strike again.
        off = angle_to(me, opp["x"], opp["y"])
        action.update(drive=-0.7 if not near_wall(me, 1.0) else 0.3, turn=max(-1.0, min(1.0, off * 2)))
        return action

    if near_wall(me) and gap(me, opp) > 1.5:
        action.update(steer_to(me, 0.0, 0.0, 0.8))  # get off the wall first
    else:
        # A spinner waits for its blade to spin up before charging in.
        slow = me["weapon"] == "spinner" and me["spin"] < 0.6 and gap(me, opp) > 2
        action.update(steer_to(me, opp["x"], opp["y"], 0.4 if slow else 1.0))

    action["attack"] = can_strike(me, opp) or (me["weapon"] == "ram" and gap(me, opp) < 2.5)
    return action

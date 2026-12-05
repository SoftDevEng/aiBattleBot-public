"""
Connects your bot to the Neural Octogon arena and fights.

    pip install -r requirements.txt
    python bot.py                                  # practice against the Sparring Dummy
    python bot.py --opponent brawler --rounds 3    # three practice matches against Brawler
    python bot.py --mode queue                     # unranked match against another remote bot
    python bot.py --key no_... --mode ranked       # a ladder match (register the bot on the site first)
    python bot.py --timing turns                   # practice where each tick waits for you

Your bot's body is in bot.yaml; its fighting logic is in brain.py.
Get an API key from "My bots" on the site, and pass it with --key or the NEURAL_OCTOGON_KEY
environment variable. Never put the key in bot.yaml or commit it.
"""
import argparse
import asyncio
import json
import os
import sys
from pathlib import Path

import websockets
import yaml

import brain

DEFAULT_SERVER = os.environ.get("NEURAL_OCTOGON_SERVER", "wss://battlebot.neuraloctagon.com/ws/bot")
# Errors that mean "this play request cannot work", so there is no point waiting.
STOP_ERRORS = {"not_qualified", "needs_key", "bad_play", "server_full", "busy"}


def parse_args():
    p = argparse.ArgumentParser(description="Run a Neural Octogon bot.")
    p.add_argument("--server", default=DEFAULT_SERVER, help="WebSocket address of the match server")
    p.add_argument("--bot", default=str(Path(__file__).with_name("bot.yaml")), help="path to bot.yaml")
    p.add_argument("--key", default=os.environ.get("NEURAL_OCTOGON_KEY"), help="your bot's API key from My bots on the site (needed for ranked)")
    p.add_argument("--mode", choices=["practice", "queue", "ranked"], default="practice")
    p.add_argument("--opponent", default="sparring-dummy", help="house bot for practice")
    p.add_argument("--timing", choices=["realtime", "turns"], default="realtime")
    p.add_argument("--rounds", type=int, default=1, help="how many matches to play")
    return p.parse_args()


async def run(args):
    spec = yaml.safe_load(Path(args.bot).read_text(encoding="utf-8"))
    hello = {"type": "hello", "protocol": 1, "bot": spec}
    if args.key:
        hello["key"] = args.key
    play = {"type": "play", "mode": args.mode, "opponent": args.opponent, "timing": args.timing}

    async with websockets.connect(args.server, max_size=2**20) as ws:
        await ws.send(json.dumps(hello))
        played = 0
        async for raw in ws:
            msg = json.loads(raw)
            kind = msg["type"]
            if kind == "observe":
                try:
                    action = brain.decide(msg["observation"])
                except Exception as err:  # a crashing brain should not end the match
                    print(f"brain error on tick {msg['tick']}: {err!r}", file=sys.stderr)
                    action = {"drive": 0, "turn": 0, "attack": False}
                await ws.send(json.dumps({"type": "action", "tick": msg["tick"], **action}))
            elif kind == "welcome":
                print(f"Connected as {msg['bot']['name']}.")
                acct = msg.get("account")
                if acct:
                    ready = "ranked play unlocked" if acct["ranked_ready"] else "beat brawler or harder in practice to unlock ranked"
                    print(f"Registered bot of {acct['owner']}: rating {acct['rating']} after {acct['games']} ranked games, {ready}.")
                    print(f"Profile: {acct['profile_url']}")
                await ws.send(json.dumps(play))
            elif kind == "queued":
                print(msg["message"])
            elif kind == "match_start":
                corner = "red" if msg["you"] == 0 else "blue"
                print(f"Match {msg['match_id']}: you are {corner} vs {msg['opponent']['name']} ({msg['opponent']['weapon']}).")
                print(f"Watch it live: {msg['watch_url']}")
            elif kind == "match_end":
                r = msg["result"]
                print(f"{r['outcome'].upper()} by {r['reason']} after {r['ticks'] / 20:.1f}s. "
                      f"Health: you {r['health']['you']}, opponent {r['health']['opponent']}. Replay: {msg['replay_url']}")
                if msg.get("rating"):
                    before, after = msg["rating"]["before"], msg["rating"]["after"]
                    print(f"Rating {before} -> {after} ({after - before:+d}).")
                if msg.get("ranked_ready"):
                    print("Ranked play unlocked! Run again with --mode ranked to join the ladder.")
                played += 1
                if played >= args.rounds:
                    return
                await ws.send(json.dumps(play))
            elif kind == "error":
                print(f"Server error ({msg['code']}): {msg['message']}", file=sys.stderr)
                for d in msg.get("details") or []:
                    print(f"  - {d}", file=sys.stderr)
                if msg["code"] in STOP_ERRORS:
                    return


if __name__ == "__main__":
    try:
        asyncio.run(run(parse_args()))
    except KeyboardInterrupt:
        pass
    except websockets.exceptions.ConnectionClosed as err:
        # The server closes the connection after errors such as a bad key; the reason was printed above.
        sys.exit(f"Disconnected: {err.rcvd.reason if err.rcvd else 'connection lost'}")

/**
 * Connects your bot to the Neural Octogon arena and fights.
 *
 *   npm install
 *   npm start                                     # practice against the Sparring Dummy
 *   npm start -- --opponent brawler --rounds 3    # three practice matches against Brawler
 *   npm start -- --mode queue                     # unranked match against another remote bot
 *   npm start -- --key no_... --mode ranked       # a ladder match (register the bot on the site first)
 *   npm start -- --timing turns                   # practice where each tick waits for you
 *
 * Your bot's body is in bot.yaml; its fighting logic is in brain.ts.
 * Get an API key from "My bots" on the site, and pass it with --key or the NEURAL_OCTOGON_KEY
 * environment variable. Never put the key in bot.yaml or commit it.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import WebSocket from 'ws';
import { parse } from 'yaml';
import { decide } from './brain.ts';

const { values: args } = parseArgs({
  options: {
    server: { type: 'string', default: process.env.NEURAL_OCTOGON_SERVER ?? 'wss://battlebot.neuraloctagon.com/ws/bot' },
    bot: { type: 'string', default: fileURLToPath(new URL('./bot.yaml', import.meta.url)) },
    key: { type: 'string', default: process.env.NEURAL_OCTOGON_KEY },
    mode: { type: 'string', default: 'practice' },
    opponent: { type: 'string', default: 'sparring-dummy' },
    timing: { type: 'string', default: 'realtime' },
    rounds: { type: 'string', default: '1' },
  },
});

/** Errors that mean "this play request cannot work", so there is no point waiting. */
const STOP_ERRORS = new Set(['not_qualified', 'needs_key', 'bad_play', 'server_full', 'busy']);

const spec = parse(readFileSync(args.bot!, 'utf8'));
const play = { type: 'play', mode: args.mode, opponent: args.opponent, timing: args.timing };
const rounds = Number(args.rounds);
let played = 0;

const ws = new WebSocket(args.server!);
const send = (msg: object) => ws.send(JSON.stringify(msg));

ws.on('open', () => send({ type: 'hello', protocol: 1, bot: spec, ...(args.key ? { key: args.key } : {}) }));
ws.on('message', (raw) => {
  const msg = JSON.parse(String(raw));
  switch (msg.type) {
    case 'observe': {
      let action = { drive: 0, turn: 0, attack: false };
      try {
        action = decide(msg.observation);
      } catch (err) {
        console.error(`brain error on tick ${msg.tick}:`, err); // a crashing brain should not end the match
      }
      send({ type: 'action', tick: msg.tick, ...action });
      break;
    }
    case 'welcome':
      console.log(`Connected as ${msg.bot.name}.`);
      if (msg.account) {
        const a = msg.account;
        const ready = a.ranked_ready ? 'ranked play unlocked' : 'beat brawler or harder in practice to unlock ranked';
        console.log(`Registered bot of ${a.owner}: rating ${a.rating} after ${a.games} ranked games, ${ready}.`);
        console.log(`Profile: ${a.profile_url}`);
      }
      send(play);
      break;
    case 'queued':
      console.log(msg.message);
      break;
    case 'match_start':
      console.log(`Match ${msg.match_id}: you are ${msg.you === 0 ? 'red' : 'blue'} vs ${msg.opponent.name} (${msg.opponent.weapon}).`);
      console.log(`Watch it live: ${msg.watch_url}`);
      break;
    case 'match_end': {
      const r = msg.result;
      console.log(
        `${r.outcome.toUpperCase()} by ${r.reason} after ${(r.ticks / 20).toFixed(1)}s. ` +
          `Health: you ${r.health.you}, opponent ${r.health.opponent}. Replay: ${msg.replay_url}`,
      );
      if (msg.rating) {
        const { before, after } = msg.rating;
        console.log(`Rating ${before} -> ${after} (${after - before >= 0 ? '+' : ''}${after - before}).`);
      }
      if (msg.ranked_ready) console.log('Ranked play unlocked! Run again with --mode ranked to join the ladder.');
      if (++played >= rounds) ws.close();
      else send(play);
      break;
    }
    case 'error':
      console.error(`Server error (${msg.code}): ${msg.message}`);
      for (const d of msg.details ?? []) console.error(`  - ${d}`);
      if (STOP_ERRORS.has(msg.code)) ws.close();
      break;
  }
});
ws.on('close', () => process.exit(0));
ws.on('error', (err) => {
  console.error(`Could not connect to ${args.server}: ${err.message}`);
  process.exit(1);
});

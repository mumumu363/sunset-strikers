// The screenshot scenes behind ?shot=start|play|goal|end. Each one builds a
// real match state and plays the engine forward with a simple autopilot for
// the human player, so every frame is the game itself, and the same seed
// always gives the same frame.

import { FIELD } from './config.js';
import { EVENT_GOAL } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const IDLE = { x: 0, y: 0, sprint: false, pass: false, shoot: false, aim: 0 };

/** A fair autopilot for staging: chase with the controlled player, pass sometimes, shoot in range. */
function autopilot(world, frame) {
  const human = world.controlled();
  if (!human) return IDLE;
  const ball = world.ball;
  let tx = ball.x; let ty = ball.y;
  if (ball.owner === human) {
    tx = FIELD.pitchX + FIELD.pitchW; ty = FIELD.pitchY + FIELD.pitchH / 2;
  }
  const dx = tx - human.x; const dy = ty - human.y;
  const d = Math.hypot(dx, dy) || 1;
  return {
    x: dx / d, y: dy / d,
    sprint: d > 190,
    pass: ball.owner === human && frame % 150 === 90,
    shoot: ball.owner === human && FIELD.pitchX + FIELD.pitchW - human.x < 240,
    aim: Math.atan2(dy, dx),
  };
}

function playSteps(world, seconds, startFrame = 0) {
  const steps = Math.floor(seconds * 60);
  for (let i = 0; i < steps; i += 1) world.step(1 / 60, autopilot(world, startFrame + i));
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: the title over a fresh kickoff. play: a match in full flow.
 * goal: a Striker shot has just gone in and the crowd is celebrating.
 * end: the clock has run out on a finished match.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    playSteps(world, 16);
    // If the staging run ended mid-celebration, play through it: this
    // scene is open play, the goal scene has the celebration of its own.
    for (let i = 0; i < 200 && world.celebration > 0; i += 1) world.step(1 / 60, IDLE);
    world.celebration = 0;
    world.score = [1, 0];
    world.clock = 74;
    return SCREEN_PLAY;
  }
  if (name === 'goal') {
    // A fresh kickoff, then the striker is played in at shooting range and
    // the engine itself scores; if a keeper or defender stops the first
    // try, try again from closer, as a real highlight reel is the goal
    // that went in, not the saves.
    world.resetPositions(0);
    const fw = world.players.find((p) => p.team === 0 && p.role === 'FW');
    for (const range of [210, 150, 105]) {
      world.ball.owner = fw;
      fw.x = FIELD.pitchX + FIELD.pitchW - range;
      fw.y = FIELD.pitchY + FIELD.pitchH / 2 + 18;
      fw.face = 1;
      let scored = false;
      for (let i = 0; i < 80; i += 1) {
        const ev = world.step(1 / 60, { ...IDLE, shoot: i === 2, aim: 0 });
        if (ev & EVENT_GOAL) { scored = true; break; }
        if (world.ball.owner && world.ball.owner !== fw) break;
      }
      if (scored) break;
    }
    world.clock = 52;
    return SCREEN_PLAY;
  }
  if (name === 'end') {
    playSteps(world, 20);
    world.score = [2, 1];
    world.clock = 0;
    world.over = true;
    return SCREEN_OVER;
  }
  return SCREEN_TITLE;
}

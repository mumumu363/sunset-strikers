// Sunset Strikers — boot and the game loop. Fixed-step simulation (60 steps
// a second) with the renderer drawing the latest state, title -> play ->
// full time -> restart. With ?shot= in the address it stages one screenshot
// scene instead of starting interactive play.

import { FIELD, STEP } from './config.js';
import { Input } from './input.js';
import { seedFromUrl } from './random.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const world = new World(seedFromUrl());
const input = new Input(canvas);

let screen = SCREEN_TITLE;
if (shot) {
  screen = stageShot(shot, world);
} else {
  world.resetPositions(0);
}

let last = performance.now();
let acc = 0;
let startQueued = false;

function frame(now) {
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += elapsed;
  while (acc >= STEP) {
    acc -= STEP;
    if (!shot) {
      if (screen === SCREEN_TITLE) {
        if (input.pressedStart && !startQueued) { screen = SCREEN_PLAY; startQueued = true; }
      } else if (screen === SCREEN_PLAY) {
        const human = world.controlled();
        world.step(STEP, input.read(human));
        if (world.over) screen = SCREEN_OVER;
      } else if (screen === SCREEN_OVER) {
        if (input.pressedStart && !startQueued) {
          world.score = [0, 0];
          world.clock = 120;
          world.over = false;
          world.resetPositions(0);
          screen = SCREEN_PLAY;
          startQueued = true;
        }
      }
    }
  }
  if (!input.pressedStart) startQueued = false;
  draw(ctx, world, screen, screen === SCREEN_PLAY ? world.controlled() : null, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

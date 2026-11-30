// Boot and the one loop: the world advances in fixed small steps, the renderer paints what
// is there, and the sound follows the light down. A session moves title → play → breathe →
// goodnight, and nothing on the way can be lost or hurried.
//
// ?seed=N fixes the night and the scramble. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { paintScene } from './scene.js';
import { createWorld, PHASE_BREATHE, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const scene = paintScene(random);
const world = createWorld(random);
const renderer = createRenderer(canvas, scene);
const audio = createAudio();

world.state.onTileHome = () => audio.chime();

const input = createInput(canvas, {
  layout: renderer.layout,
  onTap: () => {
    if (world.state.phase === PHASE_TITLE) {
      world.begin();
      audio.start();
    }
  },
  onTurn: (index) => {
    if (world.state.phase === PHASE_PLAY) world.turnTile(index);
  },
});

let announcedPhase = '';

function announce() {
  const phase = world.state.phase;
  if (phase === announcedPhase) return;
  announcedPhase = phase;
  status.textContent =
    phase === PHASE_PLAY
      ? 'The puzzle has begun. Tap a tile to turn it.'
      : phase === PHASE_BREATHE
        ? 'The picture rests. Breathe in, breathe out.'
        : phase === PHASE_GOODNIGHT
          ? 'Goodnight.'
          : 'Lullock. Tap anywhere to begin.';
}

if (shot !== null) {
  stageShot(shot, world);
  renderer.draw(world, input.focus(), 1.2);
  renderer.draw(world, input.focus(), 1.2);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let acc = 0;
  const frame = (now) => {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      acc -= STEP;
    }
    audio.update(dt);
    audio.setVolume(world.volume());
    announce();
    renderer.draw(world, input.focus(), now / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

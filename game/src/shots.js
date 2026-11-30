// The screenshot scenes behind ?shot=start|play|end. Each stages the real world into a
// moment a real session passes through — the title over the scrambled night, the puzzle
// partway home with the dusk half-deep, and the breathing cue near the end — so the frame
// is honest, and the same seed always gives the same frame.

import { BREATHE_IN, DUSK_SECONDS } from './config.js';
import { PHASE_BREATHE, PHASE_GOODNIGHT } from './world.js';

/** Set `world` to the named scene (start, play or end; any other name is start). */
export function stageShot(name, world) {
  const { state } = world;
  if (name === 'play') {
    world.begin();
    // Five tiles already home, the rest still turned: a puzzle being slowly won.
    for (let i = 0; i < state.tiles.length; i += 1) {
      if (i % 2 === 0 && i < 10) {
        const home = Math.ceil(state.tiles[i].target / 4) * 4;
        state.tiles[i].target = home;
        state.tiles[i].shown = home;
      }
    }
    state.duskElapsed = DUSK_SECONDS * 0.45;
    state.dusk = 0.45;
    for (let i = 0; i < 30; i += 1) world.step(1 / 30);
    return;
  }
  if (name === 'end') {
    world.begin();
    state.duskElapsed = DUSK_SECONDS;
    world.step(1 / 30); // the dusk completes and the breathing cue begins
    if (state.phase === PHASE_BREATHE) state.breatheElapsed = BREATHE_IN * 0.6;
    world.step(1 / 30);
    return;
  }
  if (name === 'goodnight') {
    world.begin();
    state.duskElapsed = DUSK_SECONDS;
    world.step(1 / 30);
    state.breatheElapsed = 999;
    world.step(1 / 30);
    if (state.phase === PHASE_GOODNIGHT) state.goodnightElapsed = 4;
    world.step(1 / 30);
    return;
  }
  // start: the title, resting over the untouched scrambled night.
  for (let i = 0; i < 30; i += 1) world.step(1 / 30);
}

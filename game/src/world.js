// Lullock's world: twelve square tiles of one painted night, each turned by quarter-turns,
// and the slow arc of a session — title, the winding-down puzzle, the breathing cue, and the
// goodnight rest. Nothing here can be lost: a tile only ever turns, the dusk only ever
// deepens, and when the dusk completes the session closes gently whether or not the picture
// was made whole.

import {
  BREATHE_IN, BREATHE_OUT, BREATHE_ROUNDS, COLS, DUSK_BRIGHTNESS, DUSK_SECONDS,
  DUSK_VOLUME, GOODNIGHT_FADE, ROWS, TURN_SECONDS,
} from './config.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_BREATHE = 'breathe';
export const PHASE_GOODNIGHT = 'goodnight';

/** The smoothstep curve every fade in the session follows, so nothing ever jumps. */
export function smooth(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

export function createWorld(random) {
  const tiles = [];
  for (let i = 0; i < COLS * ROWS; i += 1) {
    // Every tile starts turned away from home by one to three quarter-turns.
    const turns = 1 + Math.floor(random() * 3);
    tiles.push({ target: turns, shown: turns });
  }

  const state = {
    phase: PHASE_TITLE,
    tiles,
    /** Seconds spent in the winding-down phase. */
    duskElapsed: 0,
    /** 0 at the bright opening, 1 when the dusk has fully settled. */
    dusk: 0,
    /** True once every tile is home; stays true (the night, once whole, is not unmade). */
    whole: false,
    /** Seconds since the picture became whole. */
    wholeElapsed: 0,
    /** 0..1, how far the seams between tiles have faded since the picture became whole. */
    seamFade: 0,
    /** Seconds spent in the breathing cue, and the round it is on. */
    breatheElapsed: 0,
    /** Seconds on the goodnight card. */
    goodnightElapsed: 0,
    /** Set by main: called with a tile index when that tile settles home. */
    onTileHome: null,
  };

  /** Is every tile home and settled? */
  function isWhole() {
    return tiles.every((t) => t.target % 4 === 0 && Math.abs(t.shown - t.target) < 0.002);
  }

  /** Turn one tile a quarter-turn clockwise. Only in the play phase; always allowed there. */
  function turnTile(index) {
    if (state.phase !== PHASE_PLAY) return;
    if (index < 0 || index >= tiles.length) return;
    tiles[index].target += 1;
  }

  /** Leave the title and begin the winding down. */
  function begin() {
    if (state.phase === PHASE_TITLE) state.phase = PHASE_PLAY;
  }

  function step(dt) {
    // Tiles glide toward their targets: a critically-damped-feeling ease over TURN_SECONDS.
    const rate = 1 - Math.exp(-dt / (TURN_SECONDS / 3.2));
    for (let i = 0; i < tiles.length; i += 1) {
      const tile = tiles[i];
      const before = Math.abs(tile.shown - tile.target);
      tile.shown += (tile.target - tile.shown) * rate;
      if (Math.abs(tile.shown - tile.target) < 0.002) tile.shown = tile.target;
      const settled = before >= 0.002 && tile.shown === tile.target;
      if (settled && tile.target % 4 === 0 && state.onTileHome) state.onTileHome(i);
    }

    if (state.phase === PHASE_PLAY) {
      if (!state.whole && isWhole()) state.whole = true;
      if (state.whole) {
        state.wholeElapsed += dt;
        state.seamFade = Math.min(1, state.wholeElapsed / 4);
      }
      // The dusk deepens at its own pace; once the picture is whole and has rested a
      // little, it gathers itself a touch faster, the way eyes close sooner in the dark.
      const pace = state.whole && state.wholeElapsed > 6 ? 1 + (state.wholeElapsed - 6) / 6 : 1;
      state.duskElapsed += dt * pace;
      state.dusk = Math.min(1, state.duskElapsed / DUSK_SECONDS);
      if (state.dusk >= 1) {
        state.phase = PHASE_BREATHE;
        state.breatheElapsed = 0;
      }
    } else if (state.phase === PHASE_BREATHE) {
      state.breatheElapsed += dt;
      if (state.breatheElapsed >= (BREATHE_IN + BREATHE_OUT) * BREATHE_ROUNDS) {
        state.phase = PHASE_GOODNIGHT;
        state.goodnightElapsed = 0;
      }
    } else if (state.phase === PHASE_GOODNIGHT) {
      state.goodnightElapsed += dt;
    }
  }

  /** The scene's brightness multiplier right now: 1 on the title, gliding down in play. */
  function brightness() {
    if (state.phase === PHASE_TITLE) return 1;
    if (state.phase === PHASE_PLAY) return 1 - (1 - DUSK_BRIGHTNESS) * smooth(state.dusk);
    if (state.phase === PHASE_BREATHE) return DUSK_BRIGHTNESS * 0.8;
    return DUSK_BRIGHTNESS * 0.55;
  }

  /** The sound's volume multiplier right now, following the same curve as the light. */
  function volume() {
    if (state.phase === PHASE_TITLE) return 1;
    if (state.phase === PHASE_PLAY) return 1 - (1 - DUSK_VOLUME) * smooth(state.dusk);
    return DUSK_VOLUME;
  }

  /** The breathing cue's current shape: { label, scale } — scale 0..1 of the circle. */
  function breath() {
    const cycle = BREATHE_IN + BREATHE_OUT;
    const t = state.breatheElapsed % cycle;
    if (t < BREATHE_IN) return { label: 'breathe in', scale: smooth(t / BREATHE_IN) };
    return { label: 'breathe out', scale: 1 - smooth((t - BREATHE_IN) / BREATHE_OUT) };
  }

  /** How far the goodnight card has faded in, 0..1. */
  function goodnightFade() {
    return smooth(state.goodnightElapsed / GOODNIGHT_FADE);
  }

  return { state, turnTile, begin, step, brightness, volume, breath, goodnightFade };
}

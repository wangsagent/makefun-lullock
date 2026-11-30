// Lullock's shape: one slow rotating puzzle over a painted moonlit scene, a session that dims
// and quiets as it goes, and a short breathing cue to close. There is no score, no timer on
// screen, no fail state and nothing fast anywhere in these numbers.

/** The fixed step the world advances in, in seconds: small enough for silk-smooth fades. */
export const STEP = 1 / 120;

/** The puzzle grid: four columns by three rows of square tiles. */
export const COLS = 4;
export const ROWS = 3;

/** The painted scene's own size in pixels; tiles are SCENE_W / COLS squares. */
export const SCENE_W = 960;
export const SCENE_H = 720;

/** How long one tile's quarter-turn takes, in seconds: a slow, deliberate ease. */
export const TURN_SECONDS = 0.9;

/**
 * The length of the winding-down part of a session, in seconds. Across it the scene's
 * brightness and the sound's volume glide from full to low on a smooth curve.
 */
export const DUSK_SECONDS = 240;

/** Brightness at the end of the dusk (a multiplier, 1 = opening brightness). */
export const DUSK_BRIGHTNESS = 0.26;

/** Master volume at the end of the dusk (a multiplier of the opening volume). */
export const DUSK_VOLUME = 0.08;

/** The breathing cue: seconds to breathe in, seconds to breathe out, and how many rounds. */
export const BREATHE_IN = 4;
export const BREATHE_OUT = 6;
export const BREATHE_ROUNDS = 4;

/** After the last breath, the goodnight card fades in over this many seconds and then rests. */
export const GOODNIGHT_FADE = 3;

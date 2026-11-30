// Lullock's sound, all synthesized with WebAudio — no audio files. A slow pad of soft
// chords (Am9, Fmaj7, Cmaj9, Gadd9) crossfading every fourteen seconds under a low wash of
// filtered noise, like water moving somewhere out of sight. A single quiet bell rings when
// a tile settles home. The master gain follows the session's dusk, so the sound quiets on
// the same curve as the light.

const CHORDS = [
  [110.0, 164.81, 196.0, 246.94], // Am9 without its top C, warm and low
  [87.31, 130.81, 164.81, 220.0], // Fmaj7
  [130.81, 196.0, 246.94, 293.66], // Cmaj9
  [98.0, 146.83, 220.0, 246.94], // Gadd9
];
const CHORD_SECONDS = 14;
const FADE_SECONDS = 6;

export function createAudio() {
  let ctx = null;
  let master = null;
  let current = null; // { oscs, gain }
  let chordIndex = 0;
  let chordTimer = 0;
  let volume = 1;

  function startChord(freqs) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 820;
    filter.Q.value = 0.4;
    gain.connect(filter);
    filter.connect(master);
    const oscs = freqs.map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.value = f;
      osc.detune.value = (i - 1.5) * 3;
      osc.connect(gain);
      osc.start();
      return osc;
    });
    gain.gain.setTargetAtTime(0.055, ctx.currentTime, FADE_SECONDS / 3);
    return { oscs, gain };
  }

  function start() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55 * volume;
    master.connect(ctx.destination);

    // The lake wash: looped noise through a low filter, breathing very slowly.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brownish, softer than white
      data[i] = last * 3.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.value = 420;
    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.05;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.02;
    lfo.connect(lfoDepth);
    lfoDepth.connect(noiseGain.gain);
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(master);
    noise.start();
    lfo.start();

    current = startChord(CHORDS[0]);
    chordTimer = 0;
  }

  /** Follow the dusk: mult is the world's volume multiplier, 1 down to DUSK_VOLUME. */
  function setVolume(mult) {
    volume = mult;
    if (ctx && master) master.gain.setTargetAtTime(0.55 * mult, ctx.currentTime, 0.4);
  }

  /** Advance the chord progression. Call every frame with dt seconds. */
  function update(dt) {
    if (!ctx || !current) return;
    chordTimer += dt;
    if (chordTimer >= CHORD_SECONDS) {
      chordTimer = 0;
      const old = current;
      old.gain.gain.setTargetAtTime(0, ctx.currentTime, FADE_SECONDS / 3);
      const stopAt = ctx.currentTime + FADE_SECONDS + 1;
      for (const osc of old.oscs) osc.stop(stopAt);
      chordIndex = (chordIndex + 1) % CHORDS.length;
      current = startChord(CHORDS[chordIndex]);
    }
  }

  /** One soft bell, rung when a tile settles home. */
  function chime() {
    if (!ctx || !master) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 659.25;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.045, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + 1.5);
  }

  return { start, setVolume, update, chime };
}

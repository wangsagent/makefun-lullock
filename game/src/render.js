// Lullock's renderer: the painted night, cut into twelve turning tiles over a dark room of
// a background, the light draining out of it on the world's own curve. Everything is drawn
// with the canvas 2D API each frame — the tiles from the one painted scene, the dimming as
// layered veils of night colour, the breathing cue as a single slow circle of light.

import { COLS, ROWS, SCENE_H, SCENE_W } from './config.js';
import { PHASE_BREATHE, PHASE_GOODNIGHT, PHASE_PLAY, PHASE_TITLE, smooth } from './world.js';

const TILE_SRC = SCENE_W / COLS; // square: SCENE_H / ROWS is the same 240

/** Where the board sits for a given CSS size: centred, with room for words below. */
export function computeLayout(w, h) {
  const gapRatio = 0.05;
  const maxTileW = (w * 0.94) / (COLS + gapRatio * (COLS - 1));
  const maxTileH = (h * 0.72) / (ROWS + gapRatio * (ROWS - 1));
  const tile = Math.max(40, Math.min(maxTileW, maxTileH));
  const gap = tile * gapRatio;
  const boardW = tile * COLS + gap * (COLS - 1);
  const boardH = tile * ROWS + gap * (ROWS - 1);
  return { bx: (w - boardW) / 2, by: (h - boardH) / 2 - h * 0.03, tile, gap, boardW, boardH };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas, scene) {
  const ctx = canvas.getContext('2d');

  function layout() {
    return computeLayout(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
  }

  function drawTile(L, index, tileState) {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    const x = L.bx + col * (L.tile + L.gap);
    const y = L.by + row * (L.tile + L.gap);
    const cx = x + L.tile / 2;
    const cy = y + L.tile / 2;
    ctx.save();
    roundRect(ctx, x, y, L.tile, L.tile, Math.min(14, L.tile * 0.06));
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.rotate((tileState.shown * Math.PI) / 2);
    const scale = L.tile / TILE_SRC;
    ctx.scale(scale, scale);
    // Draw the whole scene so this tile's own patch lands centred on the origin, turned.
    ctx.drawImage(scene, -(col * TILE_SRC + TILE_SRC / 2), -(row * TILE_SRC + TILE_SRC / 2));
    ctx.restore();
    return { x, y };
  }

  function draw(world, focus, time) {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // The room around the puzzle: near-black blue, with the faintest glow at the centre.
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#060a17');
    bg.addColorStop(1, '#0a1226');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const glow = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.7);
    glow.addColorStop(0, 'rgba(70, 95, 160, 0.16)');
    glow.addColorStop(1, 'rgba(70, 95, 160, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const L = computeLayout(w, h);
    const { state } = world;
    const brightness = world.brightness();

    // The tiles, each turned to where it has eased to.
    for (let i = 0; i < state.tiles.length; i += 1) drawTile(L, i, state.tiles[i]);

    // Once the picture is whole, the unbroken scene melts over the seams.
    if (state.seamFade > 0) {
      ctx.save();
      roundRect(ctx, L.bx, L.by, L.boardW, L.boardH, 14);
      ctx.clip();
      ctx.globalAlpha = state.seamFade * 0.96;
      ctx.drawImage(scene, L.bx, L.by, L.boardW, L.boardH);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // Tile seams: soft dark lines that fade as the night becomes whole.
    const seamAlpha = 0.5 * (1 - state.seamFade) + 0.05;
    ctx.strokeStyle = `rgba(4, 7, 15, ${seamAlpha.toFixed(3)})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < state.tiles.length; i += 1) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      roundRect(ctx, L.bx + col * (L.tile + L.gap), L.by + row * (L.tile + L.gap), L.tile, L.tile, Math.min(14, L.tile * 0.06));
      ctx.stroke();
    }

    // The keyboard focus ring, when the keyboard is in use.
    if (focus.shown && state.phase === PHASE_PLAY) {
      const col = focus.index % COLS;
      const row = Math.floor(focus.index / COLS);
      ctx.strokeStyle = 'rgba(200, 214, 255, 0.5)';
      ctx.lineWidth = 2;
      roundRect(ctx, L.bx + col * (L.tile + L.gap) - 3, L.by + row * (L.tile + L.gap) - 3, L.tile + 6, L.tile + 6, 16);
      ctx.stroke();
    }

    // The dimming: veils of night over the board first, then a lighter one over all.
    const dim = 1 - brightness;
    if (dim > 0) {
      ctx.fillStyle = `rgba(3, 4, 11, ${(dim * 0.5).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = `rgba(3, 4, 11, ${(dim * 0.34).toFixed(3)})`;
      ctx.fillRect(L.bx - 8, L.by - 8, L.boardW + 16, L.boardH + 16);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (state.phase === PHASE_TITLE) {
      ctx.fillStyle = 'rgba(4, 6, 13, 0.45)';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#e9e6d8';
      ctx.font = `300 ${Math.round(Math.min(64, w * 0.09))}px Georgia, 'Times New Roman', serif`;
      ctx.fillText('Lullock', w / 2, h * 0.3);
      ctx.fillStyle = 'rgba(210, 216, 235, 0.85)';
      ctx.font = `italic 300 ${Math.round(Math.min(21, w * 0.032))}px Georgia, 'Times New Roman', serif`;
      ctx.fillText('a puzzle to fall asleep to', w / 2, h * 0.3 + Math.min(64, w * 0.09) * 0.85);
      const pulse = 0.55 + 0.3 * Math.sin(time * 1.1);
      ctx.fillStyle = `rgba(190, 198, 224, ${pulse.toFixed(3)})`;
      ctx.font = `300 ${Math.round(Math.min(17, w * 0.026))}px Georgia, 'Times New Roman', serif`;
      ctx.fillText('tap anywhere to begin', w / 2, L.by + L.boardH + 44);
    }

    if (state.phase === PHASE_PLAY) {
      // The dusk's only clock: a thin ring that fills as the light goes, no numbers.
      const cx = w / 2;
      const cy = L.by + L.boardH + 40;
      ctx.strokeStyle = 'rgba(190, 200, 230, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(220, 226, 250, 0.75)';
      ctx.beginPath();
      ctx.arc(cx, cy, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * state.dusk);
      ctx.stroke();
      const dotAngle = -Math.PI / 2 + Math.PI * 2 * state.dusk;
      ctx.fillStyle = '#e6e1cd';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(dotAngle) * 9, cy + Math.sin(dotAngle) * 9, 2.2, 0, Math.PI * 2);
      ctx.fill();

      if (state.duskElapsed < 14 && !state.whole) {
        const a = 0.65 * (1 - smooth(state.duskElapsed / 14));
        ctx.fillStyle = `rgba(185, 194, 220, ${a.toFixed(3)})`;
        ctx.font = `italic 300 ${Math.round(Math.min(16, w * 0.024))}px Georgia, 'Times New Roman', serif`;
        ctx.fillText('tap a tile to turn it — there is no hurry', w / 2, cy + 34);
      }
      if (state.whole && state.wholeElapsed < 7) {
        const a = 0.8 * (1 - smooth((state.wholeElapsed - 4) / 3));
        ctx.fillStyle = `rgba(230, 225, 205, ${a.toFixed(3)})`;
        ctx.font = `italic 300 ${Math.round(Math.min(19, w * 0.03))}px Georgia, 'Times New Roman', serif`;
        ctx.fillText('the night is whole', w / 2, cy + 34);
      }
    }

    if (state.phase === PHASE_BREATHE) {
      ctx.fillStyle = 'rgba(3, 4, 11, 0.55)';
      ctx.fillRect(0, 0, w, h);
      const { label, scale } = world.breath();
      const r = 34 + scale * 64;
      const cx = w / 2;
      const cy = h * 0.44;
      const orb = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
      orb.addColorStop(0, 'rgba(226, 230, 248, 0.5)');
      orb.addColorStop(0.7, 'rgba(190, 200, 238, 0.16)');
      orb.addColorStop(1, 'rgba(190, 200, 238, 0)');
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(230, 234, 250, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.62, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(224, 228, 244, 0.92)';
      ctx.font = `300 ${Math.round(Math.min(24, w * 0.036))}px Georgia, 'Times New Roman', serif`;
      ctx.fillText(label, cx, cy + r + 44);
    }

    if (state.phase === PHASE_GOODNIGHT) {
      const fade = world.goodnightFade();
      ctx.fillStyle = `rgba(2, 3, 8, ${(0.72 * fade).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
      // A small crescent moon over the words.
      const cx = w / 2;
      const cy = h * 0.4;
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#e8e2c8';
      ctx.beginPath();
      ctx.arc(cx, cy, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#05070f';
      ctx.beginPath();
      ctx.arc(cx + 8, cy - 5, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e9e6d8';
      ctx.font = `300 ${Math.round(Math.min(34, w * 0.05))}px Georgia, 'Times New Roman', serif`;
      ctx.fillText('goodnight', cx, cy + 62);
      ctx.restore();
    }
  }

  return { draw, layout };
}

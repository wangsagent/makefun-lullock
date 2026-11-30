// The one picture Lullock is a puzzle of: a moonlit lake, painted procedurally onto an
// offscreen canvas — gradient sky, a full moon, two hill silhouettes, pine trees, a small
// cottage with one warm window, and the moon's reflection trembling on the water. No image
// files, no network: every pixel is drawn here, the same way for the same seed.

import { SCENE_H, SCENE_W } from './config.js';

/** Paint the night scene and return it as a canvas of SCENE_W × SCENE_H. */
export function paintScene(random) {
  const canvas = document.createElement('canvas');
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  const ctx = canvas.getContext('2d');
  const W = SCENE_W;
  const H = SCENE_H;
  const horizon = Math.round(H * 0.62);

  // Sky: deep indigo at the top melting into a softer teal near the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(0.45, '#16224a');
  sky.addColorStop(0.8, '#274069');
  sky.addColorStop(1, '#33507a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 2);

  // Stars: three hundred soft points, a few with a faint cross of light.
  for (let i = 0; i < 300; i += 1) {
    const x = random() * W;
    const y = Math.pow(random(), 1.4) * horizon * 0.92;
    const r = 0.5 + random() * 1.3;
    const a = 0.25 + random() * 0.7;
    ctx.fillStyle = `rgba(235, 240, 255, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (random() < 0.05) {
      ctx.strokeStyle = `rgba(235, 240, 255, ${(a * 0.35).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - r * 4, y);
      ctx.lineTo(x + r * 4, y);
      ctx.moveTo(x, y - r * 4);
      ctx.lineTo(x, y + r * 4);
      ctx.stroke();
    }
  }

  // The moon: a pale disc with a wide, soft halo and a hint of crater shading.
  const moonX = W * 0.72;
  const moonY = H * 0.2;
  const moonR = 54;
  const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.5, moonX, moonY, moonR * 4.2);
  halo.addColorStop(0, 'rgba(214, 226, 255, 0.35)');
  halo.addColorStop(0.4, 'rgba(190, 205, 250, 0.12)');
  halo.addColorStop(1, 'rgba(190, 205, 250, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moonX - moonR * 4.2, moonY - moonR * 4.2, moonR * 8.4, moonR * 8.4);
  const moonBody = ctx.createRadialGradient(moonX - moonR * 0.35, moonY - moonR * 0.3, moonR * 0.2, moonX, moonY, moonR);
  moonBody.addColorStop(0, '#f6f2df');
  moonBody.addColorStop(0.75, '#e8e2c8');
  moonBody.addColorStop(1, '#cfc9ae');
  ctx.fillStyle = moonBody;
  ctx.beginPath();
  ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(160, 155, 130, 0.25)';
  for (const [dx, dy, r] of [[-18, 10, 11], [14, -16, 8], [20, 18, 6], [-4, 26, 5]]) {
    ctx.beginPath();
    ctx.arc(moonX + dx, moonY + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Two hill silhouettes rolling down to the lake, the far one lighter than the near one.
  const hill = (base, amp, colour, phase) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let x = 0; x <= W; x += 16) {
      const y = base + Math.sin(x / 210 + phase) * amp + Math.sin(x / 67 + phase * 2) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, horizon);
    ctx.closePath();
    ctx.fill();
  };
  hill(horizon - 74, 22, '#1c2c50', 1.3);
  hill(horizon - 30, 16, '#131f3c', 4.1);

  // The lake: a dusk-blue gradient below the horizon.
  const lake = ctx.createLinearGradient(0, horizon, 0, H);
  lake.addColorStop(0, '#2a4a75');
  lake.addColorStop(0.25, '#1d3a63');
  lake.addColorStop(1, '#0d1c38');
  ctx.fillStyle = lake;
  ctx.fillRect(0, horizon, W, H - horizon);

  // The moon's reflection: a trembling column of light under the moon.
  for (let i = 0; i < 46; i += 1) {
    const t = i / 46;
    const y = horizon + 8 + t * (H - horizon - 22);
    const wobble = Math.sin(i * 1.7) * 9 + (random() - 0.5) * 14;
    const width = 14 + t * 66 * (0.7 + random() * 0.5);
    const a = 0.16 * (1 - t * 0.75);
    ctx.fillStyle = `rgba(232, 226, 200, ${a.toFixed(3)})`;
    ctx.fillRect(moonX - width / 2 + wobble, y, width, 2.4);
  }

  // A pine shore along the bottom: dark triangles of trees on a near-black bank.
  ctx.fillStyle = '#081120';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, H - 88);
  for (let x = 0; x <= W; x += 24) ctx.lineTo(x, H - 84 + Math.sin(x / 130) * 9);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  const pine = (x, base, h) => {
    ctx.fillStyle = '#060d1a';
    ctx.beginPath();
    ctx.moveTo(x, base - h);
    ctx.lineTo(x - h * 0.22, base - h * 0.45);
    ctx.lineTo(x - h * 0.1, base - h * 0.45);
    ctx.lineTo(x - h * 0.3, base);
    ctx.lineTo(x + h * 0.3, base);
    ctx.lineTo(x + h * 0.1, base - h * 0.45);
    ctx.lineTo(x + h * 0.22, base - h * 0.45);
    ctx.closePath();
    ctx.fill();
  };
  for (let i = 0; i < 16; i += 1) {
    const x = (i / 15) * W + (random() - 0.5) * 26;
    if (x > W * 0.34 && x < W * 0.5) continue; // leave the cottage a clearing
    pine(x, H - 58 - random() * 14, 54 + random() * 52);
  }

  // The cottage: a small dark house on the left shore, one window lit warm.
  const cx = W * 0.415;
  const cy = H - 96;
  ctx.fillStyle = '#0a1424';
  ctx.fillRect(cx - 34, cy - 30, 68, 34);
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy - 30);
  ctx.lineTo(cx, cy - 56);
  ctx.lineTo(cx + 42, cy - 30);
  ctx.closePath();
  ctx.fill();
  const win = ctx.createRadialGradient(cx + 12, cy - 16, 2, cx + 12, cy - 16, 26);
  win.addColorStop(0, 'rgba(255, 196, 110, 0.85)');
  win.addColorStop(1, 'rgba(255, 196, 110, 0)');
  ctx.fillStyle = win;
  ctx.fillRect(cx - 16, cy - 44, 58, 58);
  ctx.fillStyle = '#ffca7a';
  ctx.fillRect(cx + 5, cy - 23, 14, 13);

  // Fireflies: a handful of slow gold-green sparks resting over the shore.
  for (let i = 0; i < 14; i += 1) {
    const x = random() * W;
    const y = H - 40 - random() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
    g.addColorStop(0, 'rgba(210, 240, 160, 0.8)');
    g.addColorStop(1, 'rgba(210, 240, 160, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 7, y - 7, 14, 14);
  }

  return canvas;
}

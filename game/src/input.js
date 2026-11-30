// Pointer and keyboard input, kept deliberately slow: a tap or click turns one tile, the
// arrow keys move a soft focus from tile to tile and Enter or Space turns the focused one.
// There is no dragging, no double-click and nothing that rewards speed. The board's layout
// (where the puzzle sits on screen) is asked of the renderer each time, so input and
// drawing can never disagree.

import { COLS, ROWS } from './config.js';

export function createInput(canvas, { layout, onTurn, onTap }) {
  let focus = 0;
  let focusShown = false;

  function tileAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const { bx, by, tile, gap } = layout();
    const step = tile + gap;
    const col = Math.floor((x - bx) / step);
    const row = Math.floor((y - by) / step);
    if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
    // Points landing in a gap between tiles turn nothing.
    if (x - bx - col * step > tile || y - by - row * step > tile) return -1;
    return row * COLS + col;
  }

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    onTap();
    const index = tileAt(e.clientX, e.clientY);
    if (index >= 0) {
      focus = index;
      focusShown = false;
      onTurn(index);
    }
  });

  window.addEventListener('keydown', (e) => {
    const col = focus % COLS;
    const row = Math.floor(focus / COLS);
    if (e.code === 'ArrowLeft') focus = row * COLS + Math.max(0, col - 1);
    else if (e.code === 'ArrowRight') focus = row * COLS + Math.min(COLS - 1, col + 1);
    else if (e.code === 'ArrowUp') focus = Math.max(0, row - 1) * COLS + col;
    else if (e.code === 'ArrowDown') focus = Math.min(ROWS - 1, row + 1) * COLS + col;
    else if (e.code === 'Enter' || e.code === 'Space') {
      onTap();
      onTurn(focus);
    } else return;
    focusShown = true;
    e.preventDefault();
  });

  return {
    /** The keyboard focus tile, and whether the focus ring should be drawn. */
    focus: () => ({ index: focus, shown: focusShown }),
  };
}

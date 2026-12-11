// input.js — keyboard only: arrows/WASD move one turn, 1-4 answer
// an encounter, H eats a ration, R restarts, Enter/Space confirms. Key
// presses are queued and taken once per turn so a held key never skips.
// NOTE: 'h' is NOT a move key — it eats a ration (hjkl was dropped because
// its 'h' collided with H: eat, so H used to move left instead of healing).
const MOVES = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], l: [1, 0],
};

export function createInput() {
  const queue = [];
  const handler = (event) => {
    if (event.repeat) return;
    queue.push(event.key);
    event.preventDefault();
  };
  window.addEventListener('keydown', handler);
  return {
    /** Take and clear every key pressed since the last call. */
    takeKeys() {
      return queue.splice(0, queue.length);
    },
    moveOf(key) {
      return MOVES[key] ?? null;
    },
  };
}

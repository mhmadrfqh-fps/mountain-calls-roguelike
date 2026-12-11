// random.js — one small seeded generator (mulberry32) so a seed always builds
// the same pass, the same quest and the same fights. Every die roll in the
// game comes from one of these, never from Math.random, so replays and the
// screenshot scenes are reproducible.
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(n) {
      return Math.floor(this.next() * n);
    },
    pick(list) {
      return list[this.int(list.length)];
    },
    chance(p) {
      return this.next() < p;
    },
  };
}

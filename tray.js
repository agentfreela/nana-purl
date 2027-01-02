import { YARNS } from "./engine/yarn.js";
import { ASPECT } from "./fabric.js";
import { dye } from "./quilt.js";

const W = Object.fromEntries(YARNS.map((y) => [y.id, dye(y.hex)]));
const INK = dye("#33202A");
const GOLD = [dye("#FFE79A"), dye("#E9B530"), dye("#A87417")];
const RED = [dye("#F0626A"), W.cranberry, W.oldflame];
const LINEN = [W.mothball, dye("#E9E2D6"), dye("#CFC6BC")];
const TAG = [dye("#FFE88C"), W.butter, dye("#D8A92B")];

export const DEEP = 34;
const CLOTH = 5;

const near = (u, v, x, y) => Math.hypot(u - x, v - y);

function mint(u, v) {
  const [x, y] = [u - 15.6, v - 17];
  const d = Math.hypot(x, y);
  if (d < 9.8) {
    if (d > 8.9) return RED[2];
    if (near(x, y, -3.4, -4.4) < 1.6) return W.mothball;
    return Math.sin(Math.atan2(y, x) * 4 + d * 0.42) > 0 ? (y > 5 ? RED[2] : RED[1]) : LINEN[y > 5 ? 1 : 0];
  }
  const out = Math.abs(x) - 9.2;
  if (out < 0 || out > 5.2 + Math.abs(y % 3) || Math.abs(y) > 1.8 + out * 0.95) return 0;
  return Math.abs(Math.round((y / (1.8 + out)) * 3)) % 2 ? W.lipstick : W.antacid;
}

function hankie(u, v) {
  const [x, y] = [u - 14, v - 16.6];
  const far = Math.abs(x) + Math.abs(y);
  if (far > 13.4 + 0.9 * Math.sin((x - y) * 1.15) * Math.sin((x + y) * 1.15)) return 0;
  if (far > 10.8) return W.handmedown;
  if (far > 9.6) return W.midnight;
  if (y > 0 && Math.abs(x) < 0.7) return LINEN[2];
  return y > 0 && x > 0 ? LINEN[1] : LINEN[0];
}

function bingo(u, v) {
  const [x, y] = [Math.floor(u / ASPECT), Math.floor(v) - 3];
  if (x < 0 || x > 33 || y < 0 || y > 27) return 0;
  if (x < 1 || x > 32 || y < 1 || y > 26) return W.midnight;
  if (y < 12) return W.bingo;
  const [i, j] = [(x - 1) % 6.4, (y - 12) % 5];
  if (i < 1 || j < 1) return W.bluerinse;
  if (x > 13 && x < 20 && y > 17 && y < 22) return W.lipstick;
  return i > 2 && i < 5 && j > 1 && j < 4 ? W.lint : LINEN[0];
}

function ring(u, v, found) {
  const d = near(u, v, 11, 13);
  if (d < 10.4 && d > 6.8) return GOLD[d > 9.6 || d < 7.4 ? 2 : u + v < 21 ? 0 : 1];
  if (found && Math.abs(u - 11) < 1.6 && v > 20) return GOLD[1];
  const [x, y] = [u - 19, Math.abs(v - 17.5)];
  const half = Math.min(13, 5 + x * 1.3);
  if (x < 0 || x > 39 || y > half) return 0;
  if (near(u, v, 23.4, 17.5) < 1.7) return W.gravy;
  return y > half - 1.1 || x > 37.6 ? W.gravy : v < 7 ? TAG[0] : v > 27 ? TAG[2] : TAG[1];
}

function phone(u, v) {
  const [x, y] = [u - 23, v - 3];
  const dial = near(x, y, 0, 18.4);
  if (dial < 8.2) {
    if (dial > 7.3) return RED[2];
    if (dial < 2.6) return y < 18 ? RED[0] : RED[1];
    const turn = (Math.round((Math.atan2(y - 18.4, x) / Math.PI) * 4) * Math.PI) / 4;
    return near(x, y, Math.cos(turn) * 5, 18.4 + Math.sin(turn) * 5) < 1.25 ? INK : LINEN[y > 22 ? 1 : 0];
  }
  const cup = near(Math.abs(x), y, 17, 6);
  if (cup < 5.6 || (Math.abs(x) < 18 && y > 1 - 0.0045 * (324 - x * x) && y < 6.6 - 0.006 * (324 - x * x))) return RED[y < 2 + (x * x) / 200 ? 0 : cup < 5.6 && y > 8.6 ? 2 : 1];
  if (y > 5 && y < 9.4 && Math.abs(Math.abs(x) - 7) < 1.7) return RED[2];
  const half = 10.5 + 7.5 * Math.min(1, Math.max(0, (y - 9) / 14)) ** 0.8;
  if (y < 9 || y > 28 || Math.abs(x) > half) return 0;
  return y > 26 || x > half - 1.8 ? RED[2] : y < 10.4 || x < 2.4 - half ? RED[0] : RED[1];
}

export const THINGS = [
  { wide: 23, room: 20, shape: mint },
  { wide: 21, room: 16, shape: hankie },
  { wide: 34, room: 34, shape: bingo, words: () => [["BINGO", 4, 6, W.mothball, false]] },
  { wide: 43, room: 43, shape: ring, words: (found) => [[found ? "OH" : "NO", found ? 25 : 24, 9, RED[1], true], [found ? "DEAR" : "KEY", found ? 17 : 21, 19, RED[1], !found]] },
  { wide: 34, room: 34, shape: phone },
];

export function layTray(q, x, y, wide, { things = THINGS.map((_, i) => i), out = things.length, lift = 0, found = false }) {
  for (let i = 0; i < wide; i++) for (let j = 0; j < CLOTH; j++) q.stitch(x + i, y + DEEP - CLOTH + j, j === CLOTH - 1 ? ((i >> 1) % 2 ? W.antacid : 0) || W.mothball : ((i >> 2) + (j >> 1)) % 2 ? W.antacid : W.lipstick);
  const spare = wide - things.reduce((n, k) => n + THINGS[k].room, 0);
  const gap = things.length > 1 ? Math.min(12, Math.floor(spare / (things.length - 1))) : 0;
  let left = x + Math.floor((spare - gap * (things.length - 1)) / 2);
  things.forEach((k, n) => {
    const thing = THINGS[k];
    if (n < out) {
      const top = y - (n === out - 1 ? lift : 0);
      for (let i = 1; i < thing.wide - 1; i++) if (n < out - 1 || !lift) q.stitch(left + i, y + DEEP - 4, W.oldflame);
      for (let j = 0; j < DEEP; j++)
        for (let i = 0; i < thing.wide; i++) {
          const colour = thing.shape((i + 0.5) * ASPECT, j + 0.5, found);
          if (colour) q.stitch(left + i, top + j, colour);
        }
      for (const [text, i, j, colour, bold] of thing.words?.(found) ?? []) q.write(text, left + i, top + j, colour, bold);
    }
    left += thing.room + gap;
  });
}

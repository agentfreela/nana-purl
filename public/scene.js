import { HEM, TALL, WIDE, isLive, isPurl } from "./engine/chart.js";
import { smallWidth, wrap } from "./engine/letters.js";
import { YARNS } from "./engine/yarn.js";
import { CAT, NANA } from "./cast.js";
import { ASPECT } from "./fabric.js";
import { GLOW, PURL, Quilt, dye, puff, recast } from "./quilt.js";
import { DEEP, layTray } from "./tray.js";

const W = Object.fromEntries(YARNS.map((y) => [y.id, dye(y.hex)]));
const YARN = YARNS.map((y) => dye(y.hex));
const RIB = YARNS.map((y) => dye(y.hex, PURL));
const PLUM = dye("#5A1F3D");
const PLUM_LIGHT = dye("#6C2A4C");
const PLUM_LINE = dye("#642546");
const NAVY = dye("#1D2659");
const NAVY_LIGHT = dye("#2F4390");
const STEEL = dye("#3FC1D0");
const STEEL_LIGHT = dye("#8BE6EC");
const STEEL_DARK = dye("#1B8797");
const CHALK = dye("#9A5C7A");
const NEON = dye("#39F06A", GLOW + 6);
const GOLD = dye("#E9B530");
const INK = dye("#33202A");

export const BULBS = [
  ["#FF5A45", [1, 0.3, 0.2]],
  ["#FFD94D", [1, 0.8, 0.28]],
  ["#8CF06A", [0.42, 1, 0.36]],
  ["#66BEFF", [0.3, 0.66, 1]],
  ["#FF82CB", [1, 0.42, 0.78]],
];
const BULB_DYES = BULBS.map(([hex], i) => dye(hex, GLOW + i));
const TWINKLE = dye("#FFD75A", GLOW + 5);

const FACE = {
  h: dye("#B9A5E4"), H: dye("#8F7BC6"), l: dye("#D6C9F6"), s: dye("#F9C6A7"), d: dye("#DF9A77"), c: dye("#F28C98"), r: W.cranberry, k: INK, m: dye("#B51B82"), n: dye("#780C58"),
  g: dye("#23744F"), e: dye("#15503A"), p: dye("#F791A9"), q: dye("#D3516F"), j: dye("#F2468A"), i: dye("#C5296C"), w: W.mothball, y: GOLD, Y: dye("#FFE38A"), u: dye("#24949E"), v: dye("#16707A"), W: W.mothball,
};
const FUR = { o: dye("#F9922E"), d: dye("#D9621A"), w: dye("#FBEBCB"), k: dye("#231C22"), y: dye("#FFD23E"), r: W.cranberry, R: dye("#E44A53") };
const NANA_LEVEL = { g: 3, e: 3, p: 3, q: 3, h: 6, H: 6, l: 6, r: 7, w: 6, y: 6, Y: 6, a: 7 };
const nanaRelief = puff(NANA.rows, { hHl: 1, sdcrkmnW: 1.1, ji: 1.2, w: 0.5, gepq: 1, uv: 1.3, a: 0.7 }, 9);
const handRelief = puff(NANA.hands, { sd: 0.8 }, 9);
const catRelief = puff(CAT, { odky: 1.1, bB: 1.2, rR: 0.7 }, 9);

const TITLE = {
  N: ["###.....###", "####....###", "####....###", "#####...###", "#####...###", "######..###", "###.##..###", "###.###.###", "###.###.###", "###..##.###", "###..######", "###...#####", "###...#####", "###....####", "###....####", "###.....###", "###.....###"],
  A: ["....###....", "....###....", "...#####...", "...#####...", "...##.##...", "..###.###..", "..###.###..", "..###.###..", "..##...##..", ".###...###.", ".###...###.", ".#########.", ".#########.", ".#########.", "###.....###", "###.....###", "###.....###"],
  P: ["#########..", "##########.", "###########", "###.....###", "###.....###", "###.....###", "###.....###", "###.....###", "###########", "##########.", "#########..", "###........", "###........", "###........", "###........", "###........", "###........"],
  U: [...Array(12).fill("###.....###"), "###.....###", "####...####", "###########", ".#########.", "..#######.."],
  R: ["#########..", "##########.", "###########", "###.....###", "###.....###", "###.....###", "###.....###", "###########", "##########.", "#########..", "###.###....", "###..###...", "###..####..", "###...###..", "###...####.", "###....###.", "###.....###"],
  L: [...Array(13).fill("###........"), "###########", "###########", "###########", "###########"],
};
const FLAGS = [["cranberry", "mothball"], ["butter", "oldflame"], ["dentist", "mothball"], ["antacid", "oldflame"], ["butter", "oldflame"], ["cranberry", "mothball"], ["antacid", "oldflame"], ["dentist", "mothball"]];
const FLAG = 15;

const PAPER = ["......#......", ".....###.....", "......#......", "..#..#.#..#..", ".###.....###.", "..#..#.#..#..", "......#......", ".....###.....", "......#......"];

export const BUTTONS = [
  { id: "wake", lines: ["WAKE", "HER UP"], ground: "gelatin", ink: "basement", button: "cranberry" },
  { id: "rip", lines: ["RIP IT", "BACK"], ground: "heater", ink: "mothball", button: "midnight" },
  { id: "print", lines: ["PRINT THE", "PATTERN"], ground: "mothball", ink: "cranberry", button: "spruce" },
  { id: "purse", lines: ["CHECK", "HER PURSE"], ground: "handmedown", ink: "midnight", button: "butter" },
  { id: "tune", lines: ["PLAY", "THE TUNE"], ground: "antacid", ink: "oldflame", button: "dentist" },
  { id: "swap", lines: ["SWAP", "SWEATERS"], ground: "butter", ink: "bingo", button: "lipstick" },
];

const speck = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const darker = (colour, by) => {
  const part = (s) => Math.round(((colour >> s) & 255) * by) << s;
  return ((colour & 0xff000000) | part(16) | part(8) | part(0)) >>> 0;
};

const HALL = 494;

export function plan(wide, tall) {
  const tower = wide / tall < 1.05;
  const col = tower ? (wide < 600 ? wide / 130 : Math.min(wide / 130, (tall * ASPECT) / HALL)) : Math.min(wide / 326, (tall * ASPECT) / 250);
  const cols = Math.ceil(wide / col - 1e-6);
  const rows = Math.max(tower ? HALL : 250, Math.ceil((tall * ASPECT) / col - 1e-6));
  const p = { tower, col, cols, rows, wide, tall: tower ? Math.max(tall, Math.floor((rows * col) / ASPECT)) : tall };
  if (tower) {
    const left = Math.floor((cols - 130) / 2);
    p.bar = { y: rows - 50, tall: 50 };
    p.floor = p.bar.y - 26;
    p.sweater = { x: left + 5, hem: 240 };
    p.nana = { x: left + 30, y: p.bar.y - 164 };
    p.cat = { x: left + 1, y: p.bar.y - 78 };
    p.flags = { x: left, y: 12 };
    p.talk = { x: left + 4, y: 246, wide: 122, tip: [p.nana.x + 40, p.nana.y + 6], down: true };
    p.sampler = null;
    p.buttons = BUTTONS.map((b, i) => ({ ...b, x: left + 1 + (i % 3) * 43, y: p.bar.y + 6 + Math.floor(i / 3) * 22, wide: 42, tall: 20, disc: false }));
  } else {
    const spare = cols - 326;
    p.bar = { y: rows - 32, tall: 32 };
    p.floor = p.bar.y - 27;
    p.sweater = { x: 34 + Math.round(spare * 0.4), hem: p.bar.y - 4 };
    p.nana = { x: 225 + Math.round(spare * 0.6), y: p.bar.y - 178 };
    p.cat = { x: p.nana.x - 50, y: p.bar.y - 75 };
    p.flags = { x: p.nana.x - 57 + Math.round(spare * 0.06), y: 13 };
    p.talk = { right: p.nana.x + 16, y: p.nana.y + 6, wide: 84, wider: Math.min(112, p.nana.x - p.sweater.x - 106), tip: [p.nana.x + 24, p.nana.y + 72], down: false };
    p.sampler = { x: p.nana.x - 41, y: p.nana.y + 53 };
    const from = Math.floor((cols - 323) / 2);
    p.buttons = BUTTONS.map((b, i) => ({ ...b, x: from + i * 54, y: p.bar.y + 7, wide: 53, tall: 20, disc: true }));
  }
  return p;
}

export function furnish(p, room) {
  const q = new Quilt(p.cols, p.rows);
  for (let y = 0; y < p.rows; y++)
    for (let x = 0; x < p.cols; x++) {
      if (y >= p.floor) {
        const zig = Math.abs((x % 20) - 10);
        const at = (y + Math.floor(zig * 0.7)) % 12;
        q.dot(x, y, at < 2 ? W.handmedown : at < 5 ? NAVY_LIGHT : NAVY, 1, 0.94);
        continue;
      }
      const drop = Math.floor(x / 18) % 2 ? 11 : 0;
      const tile = PAPER[(y + drop) % 22]?.[x % 18];
      q.dot(x, y, tile === "#" ? PLUM_LIGHT : x % 18 === 15 ? PLUM_LINE : PLUM, 1);
    }
  q.box(0, p.floor - 6, p.cols, 6, W.eggnog, 3);
  q.box(0, p.floor - 3, p.cols, 1, darker(W.eggnog, 0.8), 3);
  if (p.sampler) sampler(q, p.sampler.x, p.sampler.y);
  room.clear();
  bunting(q, p.flags.x, p.flags.y, p.tower ? 3 : 5);
  garland(q, p, room);
  room.lamp(6, p.nana.x + 40, p.nana.y + 30, 150, [1, 0.86, 0.62], 0.42);
  room.lamp(6, p.sweater.x + 60, p.sweater.hem - 90, 130, [1, 0.94, 0.86], 0.2);
  if (p.tower) room.lamp(6, p.sweater.x + 60, p.talk.y + 20, 90, [1, 0.95, 0.88], 0.22);
  room.lamp(5, p.nana.x + 66, p.nana.y + 104, 10, [1, 0.8, 0.3], 0.5);
  bar(q, p);
  return q;
}

function sampler(q, x, y) {
  q.box(x, y, 46, 48, dye("#9A5B2C"), 3);
  q.box(x + 1, y + 1, 44, 1, dye("#C98A4B"), 3);
  q.box(x + 3, y + 3, 40, 42, dye("#F3E6C8"), 2);
  ["HOME", "SWEET", "SPRITE"].forEach((word, i) => q.small(word, x + [11, 9, 7][i], y + 7 + i * 11, [W.cranberry, W.spruce, W.cranberry][i], 2));
  const heart = [".#.#.", "#####", "#####", ".###.", "..#.."];
  for (const at of [6, 21, 36]) q.rows(heart.map((r) => r.replaceAll("#", "a")), x + at - 1, y + 39, { a: at === 21 ? W.antacid : W.lipstick }, 2);
}

function bunting(q, x, y, gap) {
  const long = FLAG * 8 + 7 + gap;
  [..."NANAPURL"].forEach((letter, n) => {
    const left = x + n * (FLAG + 1) + (n > 3 ? gap : 0);
    const u = (left + 7 - x) / long;
    const top = y + Math.round(5 * (1 - (u * 2 - 1) ** 2));
    const [ground, ink] = FLAGS[n];
    for (let j = 0; j < 28; j++) {
      const half = j < 20 ? 7 : 7 - (j - 19) * 0.88;
      for (let i = 0; i < FLAG; i++) {
        const off = Math.abs(i - 7);
        if (off > half) continue;
        const rim = off > half - 1 || j === 27;
        q.dot(left + i, top + j, rim ? darker(W[ground], 0.78) : W[ground], 4, 1.06 - 0.012 * j - 0.02 * off);
      }
    }
    q.rows(TITLE[letter].map((r) => r.replaceAll("#", "a")), left + 2, top + 3, { a: W[ink] }, 5);
  });
  for (let i = -3; i < long + 3; i++) {
    const u = i / long;
    q.dot(x + i, y + Math.round(5 * (1 - (u * 2 - 1) ** 2)), i % 4 < 2 ? W.mothball : W.cranberry, 6);
  }
}

function garland(q, p, room) {
  const swags = Math.round(p.cols / (p.tower ? 43 : 54));
  const span = p.cols / swags;
  const line = (x) => 2 + 5 * (1 - (((x % span) / span) * 2 - 1) ** 2);
  for (let x = 0; x < p.cols; x++) {
    const mid = line(x);
    const up = 3.4 + speck(x, 1) * 1.8;
    const down = 3.2 + speck(x, 2) * 2.4;
    for (let y = Math.floor(mid - up); y <= mid + down; y++) {
      const n = speck(x, y);
      const lean = (x + y * 2) % 5;
      q.dot(x, y, n > 0.9 ? W.gelatin : lean < 2 ? W.spruce : lean < 4 ? dye("#17683B") : W.basement, 6, 1.12 - 0.06 * (y - mid + 3));
    }
  }
  let n = 0;
  for (let x = 5; x < p.cols - 2; x += 9, n++) {
    const y = Math.round(line(x + 1)) + 3;
    const phase = n % 5;
    q.box(x, y, 3, 1, INK, 7);
    q.box(x, y + 1, 3, 4, BULB_DYES[phase], 7);
    q.dot(x + 1, y + 5, BULB_DYES[phase], 7);
    room.lamp(phase, x + 1, y + 3, 13, BULBS[phase][1], 0.62);
  }
  const poms = [["lipstick", "antacid"], ["butter", "sofa"], ["handmedown", "mothball"], ["heater", "butter"], ["bluerinse", "bingo"], ["mothball", "cranberry"], ["gelatin", "spruce"], ["cranberry", "antacid"]];
  for (let i = 0; i <= swags; i++) {
    const [a, b] = poms[i % poms.length];
    q.ball(Math.round(i * span), 4, 8, (x, y, d) => (speck(x * 1.7, y * 2.3) > 0.62 ? W[b] : d > 0.9 ? darker(W[a], 0.86) : W[a]), 8);
  }
}

function bar(q, p) {
  const { y, tall } = p.bar;
  for (let j = 0; j < tall; j++)
    for (let x = 0; x < p.cols; x++) {
      const rib = x % 6 < 4;
      q.dot(x, y + j, j < 2 ? (x % 2 ? W.mothball : W.eggnog) : rib ? W.cranberry : recast(W.oldflame, PURL), 9, j < 2 ? 1.05 : 1.02 - 0.05 * Math.abs((x % 6) - 1.5) * 0.6);
    }
}

export function sewButtons(q, p, hover, pressed) {
  for (const b of p.buttons) {
    const x = b.x * 2;
    const y = b.y * 2;
    const ground = W[b.ground];
    const ink = W[b.ink];
    const hot = hover === b.id;
    q.tuck(b.x, b.y, b.wide, b.tall, pressed === b.id ? 9 : 11);
    q.patch(x, y, b.wide * 2, b.tall * 2, ground);
    for (let i = 0; i < b.wide * 2; i++) for (const j of [0, 1, b.tall * 2 - 2, b.tall * 2 - 1]) if (i % 6 < 3) q.stitch(x + i, y + j, hot ? W.mothball : ink);
    for (let j = 0; j < b.tall * 2; j++) for (const i of [0, 1, b.wide * 2 - 2, b.wide * 2 - 1]) if (j % 6 < 3) q.stitch(x + i, y + j, hot ? W.mothball : ink);
    let at = x + 9;
    if (b.disc) {
      disc(q, x + 18, y + 20, 14, W[b.button], ground);
      at = x + 33;
    }
    b.lines.forEach((line, i) => q.write(line, at, y + 9 + i * 13, ink, true));
  }
}

function disc(q, cx, cy, r, colour, thread) {
  const wide = Math.ceil(r / ASPECT);
  for (let j = -r; j <= r; j++)
    for (let i = -wide; i <= wide; i++) {
      const d = Math.hypot(i * ASPECT, j) / r;
      if (d > 1) continue;
      const lit = -(i * ASPECT * 0.5 + j * 0.8) / r;
      q.stitch(cx + i, cy + j, d > 0.74 && d < 0.84 ? darker(colour, 0.66) : d >= 0.84 ? (lit > 0.2 ? lighter(colour, 0.35) : darker(colour, 0.84)) : lit > 0.42 ? lighter(colour, 0.18) : colour);
    }
  for (const [i, j] of [[-3, -4], [2, -4], [-3, 3], [2, 3]]) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) q.stitch(cx + i + a, cy + j + b, INK);
  for (let k = -3; k <= 3; k++) q.stitch(cx + Math.round(k * 0.7), cy + k, thread);
}

function lighter(colour, by) {
  const part = (s) => Math.round(((colour >> s) & 255) + (255 - ((colour >> s) & 255)) * by) << s;
  return ((colour & 0xff000000) | part(16) | part(8) | part(0)) >>> 0;
}

const NECK_TOP = TALL + 5;
const COLLAR = (() => {
  const cells = [];
  const half = (r) => 21 * Math.sqrt(1 - (Math.max(0, r - TALL + 1) / 9) ** 2);
  const open = (r, c) => c >= 0 && c < WIDE && (r >= TALL ? Math.abs(c + 0.5 - WIDE / 2) <= half(r) : r >= 0 && !isLive(r, c));
  for (let r = TALL - 16; r <= NECK_TOP; r++)
    for (let c = 36; c < 84; c++) {
      if (!open(r, c)) continue;
      let near = 99;
      for (let dr = -6; dr <= 6; dr++) for (let dc = -5; dc <= 5; dc++) if (!open(r + dr, c + dc) && r + dr <= NECK_TOP) near = Math.min(near, Math.hypot(dr, dc * ASPECT));
      if (near <= 5.6) cells.push([c, r, "rib", near]);
      else if (r > TALL - 1) cells.push([c, r, "back", near]);
      else cells.push([c, r, "inside", near]);
    }
  return cells;
})();

function sleeve(r) {
  if (r > 176 || r < 20) return null;
  const outer = r >= 128 ? 27 * Math.sqrt((177 - r) / 49) : 27 + (4 * (128 - r)) / 106;
  const inner = r >= 128 ? 0 : (7 * (128 - r)) / 106;
  return [Math.round(inner), Math.round(outer)];
}

export function hang(q, p, s) {
  const { chart, rows, part, lift = 0 } = s;
  const x0 = p.sweater.x;
  const hem = p.sweater.hem - lift;
  const put = (c, r, colour, level, relief) => q.dot(x0 + c, hem - 1 - r, colour, level, relief);
  const done = chart.finished && rows >= TALL;
  const roomy = !p.tower || p.cols > 196;
  if (!done) baste(q, p, x0, hem, rows, roomy, s.ahead ?? []);
  if (done && roomy)
    for (let r = 20; r <= 176; r++) {
      const [inner, outer] = sleeve(r);
      const wide = outer - inner;
      for (let i = 0; i < wide; i++) {
        const across = ((i + 0.5) / wide) * 2 - 1;
        const relief = 1.1 - 0.3 * across * across;
        const cuff = r < 34;
        const colour = (c) => (cuff ? ((r - 20) % 4 < 2 && r > 23 && r < 32 ? YARN[1] : YARN[2]) : YARN[chart.rows[r][c]]);
        const purl = cuff && i % 4 >= 2;
        put(-1 - inner - i, r, purl ? recast(colour(i), PURL) : colour(i), 3, relief + 0.06 * across);
        put(WIDE + inner + i, r, purl ? recast(colour(WIDE - 1 - i), PURL) : colour(WIDE - 1 - i), 3, relief - 0.08 * across);
      }
    }
  const whole = Math.min(rows, chart.rows.length);
  for (let r = 0; r < whole; r++) {
    const row = chart.rows[r];
    for (let c = 0; c < WIDE; c++) {
      if (!isLive(r, c)) continue;
      const side = Math.min(c, WIDE - 1 - c);
      const fold = 1 + 0.045 * Math.sin(c * 0.19 + r * 0.013) - (side < 5 ? 0.05 * (5 - side) : 0) - (r < HEM ? 0.03 : 0);
      put(c, r, isPurl(r, c) ? RIB[row[c]] : YARN[row[c]], 4, fold);
    }
  }
  if (part && whole < chart.rows.length) {
    const row = chart.rows[whole];
    for (let k = 0; k < part.cols; k++) {
      const c = part.left ? k : WIDE - 1 - k;
      if (isLive(whole, c)) put(c, whole, YARN[row[c]], 4);
    }
  }
  for (const { bell, col, row } of bellsOn(chart)) if (bell.row < whole) q.rows(BELL, x0 + col - 4, hem - 1 - row, BELL_DYES, 8, bellRelief);
  if (done)
    for (const [c, r, kind, near] of COLLAR) {
      if (kind === "inside") put(c, r, darker(YARN[3], 0.62), 1, 0.7);
      else if (kind === "back") put(c, r, c % 4 < 2 ? darker(YARN[1], 0.72) : darker(YARN[2], 0.7), 2, 0.8);
      else put(c, r, c % 4 < 2 ? YARN[1] : YARN[2], 6, 1.16 - 0.1 * Math.abs(near - 2.6));
    }
  if (s.lifeline !== undefined && s.lifeline !== null && s.lifeline <= whole && !done) lifeline(q, p, x0, hem, s.lifeline, s.tag);
  if (!done) needles(q, x0, hem - 1 - whole, YARN[(chart.rows[whole] ?? chart.rows.at(-1))[2]], part);
}

const BELL = ["...bbb...", "...b.b...", "..bbbbb..", ".blyyydb.", "blWWyyydb", "blWyyyydb", "blyyyyddb", "boooooodb", "blyyyyddb", "byykkkydb", ".byykydb.", ".bdykddb.", "..bbbbb.."];
const bellRelief = puff(BELL, { bylWdok: 1.1 }, 6);
const BELL_DYES = { b: dye("#7A3F08"), l: dye("#FFDE6B"), y: dye("#FBBE24"), d: dye("#D98B0C"), o: dye("#C77A08"), W: recast(W.mothball, GLOW + 5), k: INK };

export function bellsOn(chart) {
  return chart.bands.flatMap((band, n) => {
    const far = Math.max(12, Math.min(40, (chart.bands[n - 1]?.start ?? WIDE) - 5));
    const step = (all) => Math.min(6, (far - 3) / Math.max(1, all.length - 1));
    const half = ({ all }) => ((all.length - 1) * step(all)) / 2;
    const heap = (all) => ({ all, at: Math.max(3 + half({ all }), Math.min(far - half({ all }), all.reduce((sum, bell) => sum + bell.col, 0) / all.length)) });
    const heaps = [];
    for (const bell of [...band.bells].sort((a, b) => a.col - b.col || a.row - b.row)) {
      let last = heap([bell]);
      while (heaps.length && heaps.at(-1).at + half(heaps.at(-1)) + 6 > last.at - half(last)) last = heap([...heaps.pop().all, ...last.all]);
      heaps.push(last);
    }
    return heaps.flatMap(({ all, at }) => all.map((bell, i) => ({ bell, under: band.from, col: Math.round(at + (i - (all.length - 1) / 2) * step(all)), row: band.from + 1 - (i % 2) * 3 })));
  });
}

export function bellAt(chart, r, c) {
  return bellsOn(chart).reverse().find(({ under, col, row }) => Math.abs(c - col) <= 4 && r <= Math.min(row, under) && r > row - BELL.length)?.bell;
}

function baste(q, p, x0, hem, rows, roomy, ahead) {
  const room = TALL - 18 - rows - 6;
  ahead.forEach((word, i) => {
    const r = rows + 6 + ((i + 0.5) * room) / ahead.length;
    if (room / ahead.length > 10) q.small(word, x0 + 60 - (smallWidth(word) >> 1), Math.round(hem - r - 4), CHALK, 1);
  });
  const dash = (k) => k % 6 < 3;
  const dot = (c, r) => {
    const x = x0 + c;
    const y = hem - 1 - r;
    q.dot(x, y, W.eggnog, 2, 0.86);
  };
  for (let r = rows + 3; r < TALL; r++) {
    if (dash(r) && (!roomy || r < 128)) {
      dot(-2, r);
      dot(WIDE + 1, r);
    }
  }
  for (let c = -2; c <= WIDE + 1; c++) if (dash(c + 2) && (c < 38 || c > 81)) dot(c, TALL);
  for (let r = TALL - 14; r < TALL; r++) {
    let c = 0;
    while (c < WIDE && isLive(r, c)) c++;
    if (dash(r)) {
      dot(c - 1, r);
      dot(WIDE - c, r);
    }
  }
  for (let c = 48; c < 72; c++) if (dash(c)) dot(c, TALL - 15);
  if (!roomy) return;
  for (let r = 20; r <= 176; r++) {
    const [inner, outer] = sleeve(r);
    if (!dash(r)) continue;
    dot(-1 - outer, r);
    dot(WIDE + outer, r);
    if (r < 128 && r > rows + 3) continue;
    if (r < 128 && inner > 1) {
      dot(-1 - inner, r);
      dot(WIDE + inner, r);
    }
  }
  const [inner, outer] = sleeve(20);
  for (let i = inner; i <= outer; i++)
    if (dash(i)) {
      dot(-1 - i, 19);
      dot(WIDE + i, 19);
    }
}

function lifeline(q, p, x0, hem, row, tag) {
  const y = hem - row;
  for (let c = -7; c < WIDE + 9; c++) if (c % 4 !== 3 || c < 0 || c >= WIDE) q.dot(x0 + c, y, NEON, 7);
  q.strand([[x0 + WIDE + 8, y], [x0 + WIDE + 10, y + 3], [x0 + WIDE + 9, y + 7]], NEON, 7);
  if (!tag || p.tower) return;
  const wide = Math.max(12, tag.length * 4 + 5);
  const x = x0 + WIDE + 4;
  q.tuck(x, y + 8, wide, 9, 8);
  q.patch(x * 2, (y + 8) * 2, wide * 2, 18, W.mothball);
  for (let i = 0; i < wide * 2; i++) for (const j of [0, 17]) q.stitch(x * 2 + i, (y + 8) * 2 + j, NEON);
  q.write(tag, x * 2 + 5, (y + 8) * 2 + 5, W.oldflame, true);
}

function needles(q, x0, top, wool, part) {
  const steel = (y) => [STEEL_LIGHT, STEEL, STEEL_DARK][y];
  const shaft = (a, b, y) => {
    for (let x = a; x <= b; x++)
      for (let j = 0; j < 3; j++) {
        const c = x - x0;
        const held = c >= 0 && c < WIDE && c % 3 !== 2;
        q.dot(x, y - 2 + j, held ? wool : steel(j), 7, held ? [1.1, 1, 0.8][j] : 1);
      }
  };
  const knob = (x, y) => q.ball(x, y, 6, (i, j, d) => (d > 0.8 ? W.oldflame : W.cranberry), 8);
  if (!part) {
    shaft(x0 - 12, x0 + WIDE + 11, top);
    for (let k = 0; k < 4; k++) q.box(x0 + WIDE + 12 + k * 2, top - 1, 2, k < 2 ? 2 : 1, k < 2 ? STEEL : STEEL_DARK, 7);
    knob(x0 - 13, top - 1);
    return;
  }
  const at = part.left ? part.cols : WIDE - part.cols;
  const hi = top - 1;
  if (part.left) {
    shaft(x0 - 12, x0 + at - 1, hi);
    shaft(x0 + at + 1, x0 + WIDE + 11, top);
    knob(x0 - 13, hi - 1);
    knob(x0 + WIDE + 12, top - 1);
  } else {
    shaft(x0 + at + 1, x0 + WIDE + 11, hi);
    shaft(x0 - 12, x0 + at - 1, top);
    knob(x0 + WIDE + 12, hi - 1);
    knob(x0 - 13, top - 1);
  }
  const w = [0, 2, 3, 1][part.beat % 4];
  const pick = (across) => (across < -0.3 ? STEEL_LIGHT : across > 0.4 ? STEEL_DARK : STEEL);
  q.bar(x0 + at - 10, hi + 1 + w * 0.4, x0 + at + 7, hi - 11 + w, 1.9, pick, 9);
  q.bar(x0 + at + 10, hi + 1 - w * 0.4, x0 + at - 6, hi - 13 + w, 1.9, pick, 9);
}

export function seat(q, p, s) {
  const { x, y } = p.nana;
  const wool = YARN[s.wool.ground];
  const second = YARN[s.wool.ink];
  const dyes = { ...FACE, a: wool };
  const rows = NANA.rows.slice(0, Math.max(0, p.bar.y - y));
  q.rows(rows, x, y, dyes, (ch) => NANA_LEVEL[ch] ?? 5, nanaRelief);
  for (let r = 133; r < rows.length; r++) for (let c = 34; c < 66; c++) if (rows[r][c] === "a" && (r - 133) % 9 > 5) q.dot(x + c, y + r, second, 7, nanaRelief[r * 100 + c]);
  if (rows.length > 60) {
    const eyes = NANA.eyes[s.eyes];
    q.rows(eyes, x + 36, y + 50, FACE, 5);
    q.rows(eyes.map((r) => (s.eyes === "open" ? r : [...r].reverse().join(""))), x + 55, y + 50, FACE, 5);
    q.rows(NANA.mouth[s.mouth], x + 41, y + 71, FACE, 5);
    q.rows(NANA.brow.left, x + 35, y + 42 - (s.brow > 1 ? 1 : 0), FACE, 5);
    q.rows(NANA.brow.right, x + 53, y + 38 - s.brow, FACE, 5);
  }
  if (rows.length > 112) q.rows([".y.y.", "yyyyy", ".yYy.", "yyyyy", ".y.y."], x + 64, y + 101, { y: GOLD, Y: TWINKLE }, 7);
  if (rows.length > 150) {
    const k = [0, 1.4, 2.4, 1][s.needle % 4];
    const pick = (across) => (across < -0.3 ? STEEL_LIGHT : across > 0.4 ? STEEL_DARK : STEEL);
    q.bar(x + 19, y + 156, x + 58 + k * 0.4, y + 116 + k, 2.2, pick, 7);
    q.bar(x + 80, y + 156, x + 41 - k * 0.4, y + 118 - k, 2.2, pick, 7);
    q.ball(x + 19, y + 156, 4, STEEL, 8);
    q.ball(x + 80, y + 156, 4, STEEL, 8);
    q.rows(NANA.hands, x, y + NANA.handsAt, FACE, 8, handRelief);
  }
  alarm(q, x + 82, y + 121, s);
}

function alarm(q, x, y, s) {
  const wag = s.ringing ? (s.beat % 2 ? 1 : -1) : 0;
  const cx = x + 8 + wag;
  const cy = y + 11;
  q.bar(cx - 4, cy + 7, cx - 6, cy + 11, 1.6, () => GOLD, 5);
  q.bar(cx + 4, cy + 7, cx + 6, cy + 11, 1.6, () => GOLD, 5);
  q.ball(cx - 4, cy - 8, 3.6, W.heater, 5);
  q.ball(cx + 4, cy - 8, 3.6, W.heater, 5);
  q.ball(cx, cy, 9, (i, j, d) => (d > 0.78 ? (s.ringing ? TWINKLE : W.butter) : W.mothball), 6);
  const hand = (turn, long, colour) => {
    for (let k = 0; k <= long; k += 0.5) q.dot(Math.round(cx + (Math.sin(turn) * k) / ASPECT), Math.round(cy - Math.cos(turn) * k), colour, 6);
  };
  hand((s.minute / 720) * Math.PI * 2, 3.4, W.cranberry);
  hand(((s.minute % 60) / 60) * Math.PI * 2, 5.6, INK);
}

const TAIL_FROM = 27;
export function curl(q, p, s) {
  const { x, y } = p.cat;
  const wool = YARN[s.wool.ground];
  const dyes = { ...FUR, b: wool, B: s.wool.light ? darker(wool, 0.78) : lighter(wool, 0.24) };
  for (let r = 0; r < CAT.length; r++) {
    const row = CAT[r];
    const gap = r >= TAIL_FROM && r < 71 ? row.indexOf(".", 24) : -1;
    const sway = gap > 0 ? Math.round(s.tail * ((72 - r) / 45) ** 1.6) : 0;
    for (let c = 0; c < row.length; c++) {
      let ch = row[c];
      if (ch === ".") continue;
      if (s.wink && r >= 29 && r <= 32 && c < 30 && (ch === "k" || ch === "y")) ch = r === 31 ? "k" : "o";
      q.dot(x + c + (gap > 0 && c > gap ? sway : 0), y + r, dyes[ch], ch === "b" || ch === "B" ? 8 : ch === "r" || ch === "R" ? 9 : 7, catRelief[r * row.length + c]);
    }
  }
}

function sag(from, to, drop, steps = 26) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const u = i / steps;
    return [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + drop * 4 * u * (1 - u)];
  });
}

export function wind(q, p, s) {
  const wool = YARN[s.wool.ground];
  const dark = darker(wool, 0.62);
  const ball = [p.cat.x + 11, p.cat.y + 71];
  q.strand(sag(ball, [p.nana.x + 40, p.nana.y + 160], p.tower ? 4 : 12), wool, 8, dark);
  if (s.free) q.strand(s.free, wool, 8, dark);
}

export function crimped(from, to, wave, loose) {
  return sag(from, to, 18, 90).map(([x, y], i) => [x + Math.sin(i * 0.9 + wave) * loose, y + Math.cos(i * 0.9 + wave) * loose * 0.8]);
}

export function workingYarn(p, rows, part) {
  if (p.tower) return null;
  const at = p.sweater.x + (part.left ? part.cols : WIDE - part.cols);
  const y = p.sweater.hem - rows - 4;
  const out = p.sweater.x + WIDE + 26;
  const turn = [out, Math.min(y + 20, p.cat.y + 30)];
  return [...sag([at, y], turn, -14 - (out - at) * 0.06, 22), ...sag(turn, [p.cat.x + 3, p.cat.y + 58], 6, 14)];
}

export function snore(q, p, phase) {
  const x = p.nana.x - 6;
  const y = p.nana.y + 34;
  const up = phase % 4;
  if (up > 0) q.small("Z", x + 14, y + 8 - up, W.eggnog, 8);
  if (up > 1) q.big("Z", x + 3, y - 10 - up, W.eggnog, 8);
  if (up > 2) q.big("Z", x - 10, y - 26 - up, W.eggnog, 8);
}

export function measure(p, talk) {
  const broad = p.talk.wider && (talk.text?.length ?? 0) > 84 ? p.talk.wider : p.talk.wide;
  const inner = broad * 2 - 18;
  const head = talk.head ? wrap(talk.head.toUpperCase(), Math.floor(inner * 0.84)) : [];
  const lines = talk.text ? wrap(talk.text, inner) : [];
  const actions = talk.actions ?? [];
  const tall = Math.ceil((13 + head.length * 11 + (head.length && lines.length ? 3 : 0) + (talk.tray ? DEEP + 5 : 0) + lines.length * 11 + (talk.secret !== undefined || talk.entry !== undefined ? 15 : 0) + (actions.length ? 19 : 0)) / 2);
  const x = p.talk.right ? p.talk.right - broad : p.talk.x;
  return { x, y: p.talk.y, wide: broad, tall, head, lines };
}

export function speak(q, p, talk) {
  const m = measure(p, talk);
  const paper = W.mothball;
  const [tx, ty] = p.talk.tip;
  const y = m.y;
  if (p.talk.down) {
    const from = y + m.tall - 1;
    for (let j = 0; j <= ty - from; j++) {
      const u = j / Math.max(1, ty - from);
      const half = 5 * (1 - u);
      for (let i = -half; i <= half; i++) q.dot(Math.round(tx + i), from + j, paper, 10);
    }
  } else {
    const from = Math.min(y + m.tall - 14, ty - 12);
    for (let j = 0; j <= ty - from; j++) {
      const u = j / (ty - from);
      const end = m.x + m.wide - 1 + (tx - m.x - m.wide + 1) * u;
      const start = end - 12 * (1 - u) ** 0.8;
      for (let i = Math.round(start); i <= end; i++) q.dot(i, from + j, paper, 10);
    }
  }
  q.tuck(m.x, y, m.wide, m.tall, 10);
  const x0 = m.x * 2;
  const y0 = y * 2;
  const wide = m.wide * 2;
  const tall = m.tall * 2;
  q.patch(x0, y0, wide, tall, paper);
  const edge = W.cranberry;
  for (let i = 0; i < wide; i++) {
    if (i % 6 < 3) for (const j of [0, 1, 2]) for (const r of [j, tall - 1 - j]) if (j < 1 || i % 6 === 0) q.stitch(x0 + i, y0 + r, edge);
  }
  for (let j = 0; j < tall; j++) if (j % 6 < 3) for (const i of [0, 1, 2]) for (const c of [i, wide - 1 - i]) if (i < 1 || j % 6 === 0) q.stitch(x0 + c, y0 + j, edge);
  let at = y0 + 7;
  let left = talk.shown ?? Infinity;
  for (const line of m.head) {
    q.write(line, x0 + 9, at, W.cranberry, true, left);
    left -= line.length;
    at += 11;
  }
  if (m.head.length && m.lines.length) at += 3;
  if (talk.tray) {
    layTray(q, x0 + 9, at, wide - 18, talk.tray);
    at += DEEP + 5;
  }
  for (const line of m.lines) {
    if (left > 0) q.write(line, x0 + 9, at, INK, false, left);
    left -= line.length;
    at += 11;
  }
  const spots = [];
  if (talk.secret !== undefined) {
    for (let i = 0; i < wide - 18; i++) if (i % 4 < 2) q.stitch(x0 + 9 + i, at + 11, W.lint);
    const colours = ["lipstick", "dentist", "sofa", "bingo", "heater", "spruce"];
    for (let k = 0; k < Math.min(talk.secret, 20); k++) for (let j = 0; j < 6; j++) for (let i = 0; i < 5; i++) if (Math.hypot((i - 2) * ASPECT, j - 2.5) < 3.2) q.stitch(x0 + 10 + k * 7 + i, at + 3 + j, W[colours[k % 6]]);
  } else if (talk.entry !== undefined) {
    for (let i = 0; i < wide - 18; i++) if (i % 4 < 2) q.stitch(x0 + 9 + i, at + 12, W.lint);
    let tail = talk.entry;
    while (smallWidth(tail) + tail.length > wide - 28) tail = tail.slice(1);
    const end = x0 + 11 + q.write(tail, x0 + 10, at + 2, W.basement, true);
    for (let j = 0; j < 9; j++) q.stitch(end, at + 1 + j, W.heater);
  }
  if (talk.secret !== undefined || talk.entry !== undefined) {
    spots.push({ id: "entry", x: m.x + 4, y: at >> 1, wide: m.wide - 8, tall: 7 });
    at += 15;
  }
  if (talk.actions?.length && left > -1) {
    let x = x0 + 9;
    at += 4;
    for (const a of talk.actions) {
      const w = smallWidth(a.label) + a.label.replaceAll(" ", "").length + 9;
      const ground = W[a.ground ?? "spruce"];
      q.patch(x, at, w, 13, ground);
      q.write(a.label, x + 5, at + 3, W[a.ink ?? "mothball"], true);
      if (talk.hover === a.id) for (let i = 0; i < w; i++) if (i % 4 < 2) for (const j of [0, 12]) q.stitch(x + i, at + j, W[a.ink ?? "mothball"]);
      spots.push({ id: a.id, label: a.label, x: x / 2, y: at / 2, wide: w / 2, tall: 6.5 });
      x += w + 6;
    }
  }
  return { ...m, spots, letters: [...m.head, ...m.lines].reduce((n, l) => n + l.length, 0) };
}

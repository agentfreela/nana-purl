import { KINDS, YARNS, hasYarn, yarn } from "./yarn.js";
import { BIG_TALL, canSpell, eachBigStitch, wordWidth } from "./letters.js";
import { ICONS, MOTIFS, TOKEN_TALL } from "./motifs.js";

export const WIDE = 120;
export const TALL = 180;
export const HEM = 14;
export const YOKE = 16;
export const WEEK = 7;
export const BODY = TALL - HEM - YOKE;
export const SLOT = 12;
export const STRIP = 3;
export const QUIET = 15;
export const PLAIN = 20;
export const BUSY = 30;
export const BUSY_FROM = 8;
export const GAUGE = { stitches: 22, rows: 30 };
export const NIGHT = "midnight";
export const DAY = "handmedown";
export const LATE_UNTIL = 300;
export const LONGEST_WORD = 12;
export const ASLEEP = "sheep";

const SNOW = [[3, 1], [7, 4], [11, 1]];
const TREE = ["..#..", "#####", ".###.", "..#.."];

const NECK = [24, 28, 32, 36, 38, 40, 42, 42, 42, 42, 42, 42, 42, 42];

export function neckOpening(row) {
  const i = row - (TALL - NECK.length);
  return i < 0 || i >= NECK.length ? 0 : NECK[i];
}

export function isLive(row, col) {
  const gap = neckOpening(row);
  return !gap || col < (WIDE - gap) / 2 || col >= (WIDE + gap) / 2;
}

export function isPurl(row, col) {
  return row < HEM && col % 4 >= 2;
}

export function bandRows(count, used, daysLeft) {
  const spare = BODY - used - PLAIN * daysLeft;
  if (count === 0) return QUIET;
  return count >= BUSY_FROM && spare >= BUSY - PLAIN ? BUSY : PLAIN;
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [x, y] = [a, b].map((id) => luminance(YARNS[yarn(id)].hex)).sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const SHADES = [[0.6, "very light"], [0.36, "light"], [0.162, "medium"], [0.05, "dark"], [0, "very dark"]];

export function shade(id) {
  const lit = luminance(YARNS[yarn(id)].hex);
  return SHADES.find(([from]) => lit >= from)[1];
}

export function checkChoice(choice, before = []) {
  const problems = [];
  const word = String(choice.word || "").toUpperCase().trim().replace(/\s+/g, " ");
  if (!word) problems.push("the word is missing");
  else if (!canSpell(word)) problems.push(`the word can only use letters, digits and ! ? ' . : - &, not "${word}"`);
  else if (word.length > LONGEST_WORD || wordWidth(word) > WIDE - 24) problems.push(`"${word}" is too long, keep it to ${LONGEST_WORD} characters or fewer`);
  if (!MOTIFS.has(choice.motif)) problems.push(`there is no motif called "${choice.motif}"`);
  else if (before.some((b) => b.motif === choice.motif)) problems.push(`the ${choice.motif} is already on this sweater, pick another motif`);
  const wool = ["ground", "ink", "spark"].map((k) => choice[k]);
  for (const id of wool) if (!hasYarn(id)) problems.push(`there is no yarn called "${id}"`);
  if (wool.every(hasYarn)) {
    if (new Set(wool).size < 3) problems.push("use three different yarns");
    if (contrast(choice.ground, choice.ink) < 2.4) problems.push(`nobody can see ${choice.ink} on ${choice.ground}, pick a pair with more contrast`);
    if (contrast(choice.ground, choice.spark) < 1.35 && contrast(choice.ink, choice.spark) < 1.35) problems.push(`${choice.spark} gets lost between the other two`);
    const last = before.at(-1);
    if (last && last.ground === choice.ground) problems.push(`the last band already has ${choice.ground} behind it, change the background`);
  }
  if (before.some((b) => b.word === word)) problems.push(`"${word}" is already on this sweater`);
  return { ok: problems.length === 0, problems, choice: { word, motif: choice.motif, ground: choice.ground, ink: choice.ink, spark: choice.spark } };
}

export function placeCommits(commits) {
  const slots = WIDE;
  const height = new Array(slots).fill(0);
  return commits.map((commit, index) => {
    const want = Math.min(slots - 1, Math.floor(commit.minute / SLOT));
    let col = want;
    while (col < slots && height[col] >= STRIP) col++;
    if (col === slots) {
      col = want;
      while (col >= 0 && height[col] >= STRIP) col--;
    }
    if (col < 0) return { index, col: -1, level: -1 };
    return { index, col, level: height[col]++ };
  });
}

function blank(rows, id) {
  return Array.from({ length: rows }, () => new Uint8Array(WIDE).fill(yarn(id)));
}

function motifColumns(word, motif) {
  const w = wordWidth(word);
  const start = Math.floor((WIDE - w) / 2);
  const side = start - 2;
  const count = Math.max(0, Math.floor((side + 1) / (motif.wide + 2)));
  const columns = [];
  if (count) {
    const gap = (side - count * motif.wide) / (count + 1);
    for (let i = 0; i < count; i++) {
      const x = Math.round(gap + i * (motif.wide + gap));
      columns.push({ x, flip: false }, { x: WIDE - x - motif.wide, flip: true });
    }
  }
  return { start, columns };
}

export function knitBand(commits, choice, rows) {
  const ground = yarn(choice.ground);
  const ink = yarn(choice.ink);
  const spark = yarn(choice.spark);
  const band = blank(rows, choice.ground);
  const marks = [];
  const bells = [];
  band[0].fill(ink);
  const wordAt = rows === QUIET ? 2 : 7;
  if (rows > QUIET) {
    for (let r = 1; r <= STRIP; r++) for (let c = 0; c < WIDE; c++) band[r][c] = yarn(c * SLOT < 360 || c * SLOT >= 1080 ? NIGHT : DAY);
    band[STRIP + 1].fill(ink);
    for (const place of placeCommits(commits)) {
      if (place.col < 0) continue;
      const commit = commits[place.index];
      band[1 + place.level][place.col] = yarn(KINDS[commit.kind].yarn);
      marks.push({ row: 1 + place.level, col: place.col, rows: 1, cols: 1, commit: place.index });
      if (commit.minute < LATE_UNTIL) bells.push({ row: 1 + place.level, col: place.col, commit: place.index });
    }
  }
  const motif = MOTIFS.get(rows === QUIET ? ASLEEP : choice.motif);
  const { start, columns } = motifColumns(choice.word, motif);
  eachBigStitch(choice.word, (x, y) => {
    band[wordAt + BIG_TALL - 1 - y][start + x] = ink;
  });
  for (const { x, flip } of columns)
    for (let y = 0; y < motif.tall; y++)
      for (let i = 0; i < motif.wide; i++) {
        const mark = motif.rows[y][flip ? motif.wide - 1 - i : i];
        if (mark !== ".") band[wordAt - 1 + motif.tall - 1 - y][x + i] = mark === "#" ? ink : spark;
      }
  if (rows === QUIET) {
    const flake = contrast(choice.ground, choice.spark) < 1.5 ? ink : spark;
    const word = { x: start - 1, wide: WIDE - 2 * start + 2 };
    const clear = (c) => [word, ...columns.map(({ x }) => ({ x, wide: motif.wide }))].every((box) => c < box.x || c >= box.x + box.wide);
    for (const [r, shift] of SNOW) for (let c = shift; c < WIDE; c += 6) if (clear(c) && clear(WIDE - 1 - c)) band[r][c] = band[r][WIDE - 1 - c] = flake;
  }
  if (rows === BUSY) {
    for (let c = 0; c < WIDE; c++) if (c % 2) band[PLAIN][c] = ink;
    const shown = commits.slice(0, 12);
    const step = Math.floor(WIDE / Math.max(shown.length, 8));
    const first = Math.floor((WIDE - step * shown.length + step - TOKEN_TALL) / 2);
    shown.forEach((commit, n) => {
      const icon = ICONS.get(commit.kind);
      const colour = paradeYarn(commit.kind, ground, ink);
      const left = first + n * step;
      for (let y = 0; y < TOKEN_TALL; y++)
        for (let i = 0; i < TOKEN_TALL; i++) if (icon[y][i] === "#") band[PLAIN + 2 + TOKEN_TALL - 1 - y][left + i] = colour;
      marks.push({ row: PLAIN + 2, col: left, rows: TOKEN_TALL, cols: TOKEN_TALL, commit: n });
    });
  }
  return { rows: band, start, marks, bells };
}

function paradeYarn(kind, ground, ink) {
  const id = KINDS[kind].yarn;
  return yarn(id) === ground || contrast(id, YARNS[ground].id) < 1.5 ? ink : yarn(id);
}

function hemRows() {
  return Array.from({ length: HEM }, (_, r) => new Uint8Array(WIDE).fill(yarn(r === 3 || r === 4 || r === 7 || r === 8 ? "mothball" : "cranberry")));
}

function fillerRows(count) {
  return Array.from({ length: count }, (_, i) => {
    const r = i % 10;
    const row = new Uint8Array(WIDE).fill(yarn(r % 5 === 4 ? "cranberry" : "mothball"));
    if (r < 4) for (let c = 0; c < WIDE; c++) if ((c + r) % 6 < 3) row[c] = yarn("cranberry");
    if (r > 4 && r < 9) for (let c = 0; c < WIDE; c++) if (TREE[r - 5][(c + 7) % 8] === "#") row[c] = yarn("spruce");
    return row;
  });
}

function yokeRows() {
  return Array.from({ length: YOKE }, (_, r) => {
    const row = new Uint8Array(WIDE).fill(yarn("cranberry"));
    if (r % 4 === 2) for (let c = 0; c < WIDE; c++) if (c % 6 === (r % 8 === 2 ? 1 : 4)) row[c] = yarn("mothball");
    return row;
  });
}

export function markAt(band, r, c) {
  const off = (m) => Math.abs(m.row + (m.rows - 1) / 2 - r) + Math.abs(m.col + (m.cols - 1) / 2 - c);
  const near = band.marks.filter((m) => r >= m.row - 1 && r <= m.row + m.rows && c >= m.col - 1 && c <= m.col + m.cols);
  return near.sort((a, b) => off(a) - off(b))[0];
}

export function knit(days) {
  const rows = hemRows();
  const bands = [];
  let used = 0;
  days.slice(0, WEEK).forEach((day, i) => {
    const tall = bandRows(day.commits.length, used, WEEK - i);
    const band = knitBand(day.commits, day.choice, tall);
    const from = rows.length;
    rows.push(...band.rows);
    bands.push({ day: i, date: day.date, from, rows: tall, start: band.start, marks: band.marks.map((m) => ({ ...m, row: m.row + from })), bells: band.bells.map((b) => ({ ...b, row: b.row + from })) });
    used += tall;
  });
  const finished = days.length >= WEEK;
  if (finished) rows.push(...fillerRows(BODY - used), ...yokeRows());
  return { wide: WIDE, tall: TALL, rows, bands, finished };
}

export function liveStitches(row) {
  return WIDE - neckOpening(row);
}

export function countYarn(chart) {
  const totals = new Array(YARNS.length).fill(0);
  chart.rows.forEach((row, r) => row.forEach((y, c) => isLive(r, c) && totals[y]++));
  return totals;
}

export function runs(chart, r) {
  const out = [];
  const row = chart.rows[r];
  for (let c = 0; c < WIDE; c++) {
    if (!isLive(r, c)) {
      if (out.at(-1)?.yarn !== -1) out.push({ yarn: -1, count: 0 });
      out.at(-1).count++;
      continue;
    }
    if (out.at(-1)?.yarn === row[c]) out.at(-1).count++;
    else out.push({ yarn: row[c], count: 1 });
  }
  return out;
}

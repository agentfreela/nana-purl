import { KINDS, YARNS, yarn } from "./yarn.js";
import { BIG_LETTERS, BIG_TALL, bigGlyph } from "./letters.js";
import { MOTIFS } from "./motifs.js";
import { BUSY, DAY, HEM, NIGHT, PLAIN, QUIET, SLOT, STRIP, WIDE, YOKE, TALL } from "./chart.js";

const KIND_BY_YARN = new Map(Object.entries(KINDS).map(([kind, k]) => [yarn(k.yarn), kind]));
const LETTERS = [...BIG_LETTERS].map((ch) => ({ ch, ...bigGlyph(ch) })).sort((a, b) => b.wide - a.wide);

const solid = (row) => row.every((y) => y === row[0]);

function isClock(rows, r) {
  if (!rows[r]) return false;
  const allowed = new Set([yarn(NIGHT), yarn(DAY), ...KIND_BY_YARN.keys()]);
  let night = 0;
  let day = 0;
  for (const y of rows[r]) {
    if (!allowed.has(y)) return false;
    if (y === yarn(NIGHT)) night++;
    if (y === yarn(DAY)) day++;
  }
  return night > 0 && day > 0;
}

function readClock(rows, from) {
  const commits = [];
  for (let c = 0; c < WIDE; c++)
    for (let level = 0; level < STRIP; level++) {
      const kind = KIND_BY_YARN.get(rows[from + level][c]);
      if (kind) commits.push({ minute: c * SLOT, kind });
    }
  return commits;
}

function readMotif(rows, from, ground, ink) {
  const cell = (r, c) => {
    const y = rows[r][c];
    return y === ground ? "." : y === ink ? "#" : "o";
  };
  const found = [];
  const taken = new Array(WIDE).fill(false);
  let spark;
  for (const motif of MOTIFS.values()) {
    for (const flip of [false, true])
      for (let x = 0; x + motif.wide <= WIDE; x++) {
        if (taken[x] || taken[x + motif.wide - 1]) continue;
        let same = true;
        for (let y = 0; same && y < motif.tall; y++)
          for (let i = 0; same && i < motif.wide; i++) same = cell(from + motif.tall - 1 - y, x + i) === motif.rows[y][flip ? motif.wide - 1 - i : i];
        if (!same) continue;
        for (let i = 0; i < motif.wide; i++) taken[x + i] = true;
        for (let r = from; r < from + motif.tall; r++) for (let i = 0; i < motif.wide; i++) if (cell(r, x + i) === "o") spark = rows[r][x + i];
        found.push(motif.name);
      }
    if (found.length) break;
  }
  return { motif: found[0] ?? null, times: found.length, taken, spark };
}

function readWord(rows, from, ink, taken) {
  let word = "";
  let end = null;
  for (let x = 0; x < WIDE; x++) {
    if (taken[x]) continue;
    const letter = LETTERS.find((g) => {
      if (x + g.wide > WIDE) return false;
      for (let i = 0; i < g.wide; i++) if (taken[x + i]) return false;
      for (let y = 0; y < BIG_TALL; y++) for (let i = 0; i < g.wide; i++) if ((rows[from + BIG_TALL - 1 - y][x + i] === ink) !== (g.rows[y][i] === "#")) return false;
      return true;
    });
    if (!letter) continue;
    if (end !== null && x - end >= 6) word += " ".repeat(Math.round((x - end - 2) / 4));
    word += letter.ch;
    end = x + letter.wide;
    x = end - 1;
  }
  return word;
}

export function readBack(rows) {
  const bands = [];
  let r = HEM;
  while (r < rows.length && r < TALL - YOKE) {
    if (!solid(rows[r])) break;
    const ink = rows[r][0];
    const clock = isClock(rows, r + 1);
    if (!clock) {
      if (r + QUIET > rows.length) break;
      const ground = rows[r + 1][0];
      const word = readWord(rows, r + 2, ink, readMotif(rows, r + 1, ground, ink).taken);
      if (!word) break;
      bands.push({ from: r, rows: QUIET, quiet: true, word, motif: null, ground: YARNS[ground].id, ink: YARNS[ink].id, commits: [] });
      r += QUIET;
      continue;
    }
    const ground = rows[r + STRIP + 2][0];
    const picture = readMotif(rows, r + 6, ground, ink);
    const next = rows[r + PLAIN];
    const tall = next && !solid(next) ? BUSY : PLAIN;
    bands.push({
      from: r,
      rows: tall,
      quiet: false,
      word: readWord(rows, r + 7, ink, picture.taken),
      motif: picture.motif,
      ground: YARNS[ground].id,
      ink: YARNS[ink].id,
      spark: picture.spark === undefined ? null : YARNS[picture.spark].id,
      commits: readClock(rows, r + 1),
    });
    r += tall;
  }
  return bands;
}

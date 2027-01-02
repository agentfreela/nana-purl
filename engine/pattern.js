import { YARNS } from "./yarn.js";
import { GAUGE, HEM, TALL, WIDE, countYarn, isLive, liveStitches } from "./chart.js";

const LOOP = 21.6;
const WASTE = 1.15;
const METRES_PER_BALL = 125;
const GRAMS_PER_BALL = 50;

export const CM_PER_STITCH = 10 / GAUGE.stitches;
export const CM_PER_ROW = 10 / GAUGE.rows;
export const LOOP_CM = Math.sqrt(LOOP / ((GAUGE.stitches / 10) * (GAUGE.rows / 10)));

export const SLEEVE = { cuff: 52, top: 96, rows: 132, rib: 14 };

export function sleeveRow(r) {
  if (r < SLEEVE.rib) return SLEEVE.cuff;
  const pairs = (SLEEVE.top - SLEEVE.cuff) / 2;
  const every = Math.floor((SLEEVE.rows - SLEEVE.rib - 6) / pairs);
  return Math.min(SLEEVE.top, SLEEVE.cuff + 2 * Math.floor((r - SLEEVE.rib) / every));
}

export function sleeveIncreases() {
  const rows = [];
  for (let r = 1; r < SLEEVE.rows; r++) if (sleeveRow(r) > sleeveRow(r - 1)) rows.push(r + 1);
  return rows;
}

export function mainYarn(row) {
  const seen = new Map();
  for (const y of row) seen.set(y, (seen.get(y) || 0) + 1);
  return [...seen].sort((a, b) => b[1] - a[1])[0][0];
}

function floats(chart) {
  const extra = new Array(YARNS.length).fill(0);
  chart.rows.forEach((row, r) => {
    const live = [...row].filter((_, c) => isLive(r, c));
    const used = new Set(live);
    if (used.size < 2) return;
    for (const y of used) extra[y] += (live.length - live.filter((v) => v === y).length) * CM_PER_STITCH;
  });
  return extra;
}

export function shopping(chart) {
  const front = countYarn(chart);
  const floating = floats(chart);
  const back = new Array(YARNS.length).fill(0);
  const sleeves = new Array(YARNS.length).fill(0);
  chart.rows.forEach((row, r) => (back[mainYarn(row)] += liveStitches(r) + (r >= TALL - 4 ? 0 : WIDE - liveStitches(r))));
  for (let r = 0; r < Math.min(SLEEVE.rows, chart.rows.length); r++) sleeves[mainYarn(chart.rows[r])] += 2 * sleeveRow(r);
  const list = [];
  YARNS.forEach((y, i) => {
    const stitches = front[i] + back[i] + sleeves[i];
    if (!stitches) return;
    const metres = ((stitches * LOOP_CM + floating[i]) / 100) * WASTE;
    list.push({ yarn: i, name: y.name, front: front[i], back: back[i], sleeves: sleeves[i], stitches, metres: Math.ceil(metres), balls: Math.max(1, Math.ceil(metres / METRES_PER_BALL)), grams: Math.ceil((metres / METRES_PER_BALL) * GRAMS_PER_BALL) });
  });
  return list.sort((a, b) => b.metres - a.metres);
}

export function size(chart) {
  return { chest: Math.round(2 * WIDE * CM_PER_STITCH), length: Math.round(chart.rows.length * CM_PER_ROW), full: Math.round(TALL * CM_PER_ROW), sleeve: Math.round(SLEEVE.rows * CM_PER_ROW), hem: Math.round(HEM * CM_PER_ROW * 10) / 10 };
}

export function longFloats(chart, longest = 7) {
  const rows = [];
  chart.rows.forEach((row, r) => {
    const used = new Set(row);
    if (used.size < 2) return;
    let run = 1;
    let most = 1;
    for (let c = 1; c < WIDE; c++) {
      run = isLive(r, c) && row[c] === row[c - 1] ? run + 1 : 1;
      most = Math.max(most, run);
    }
    if (most > longest) rows.push(r);
  });
  return rows;
}

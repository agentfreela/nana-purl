import test from "node:test";
import assert from "node:assert/strict";
import { TALL, WIDE, countYarn, isLive, knit, liveStitches } from "../src/engine/chart.js";
import { leaflet, letters, symbol, writtenRow } from "../src/engine/leaflet.js";
import { LOOP_CM, SLEEVE, shopping, size, sleeveIncreases, sleeveRow } from "../src/engine/pattern.js";
import { YARNS } from "../src/engine/yarn.js";
import { rgb } from "../src/engine/pdf.js";
import { week } from "./helpers.js";

const info = { title: "test", repo: "someone/something" };
const days = week([4, 18, 0, 12, 8, 7, 4]);
const chart = knit(days);

function open(bytes) {
  const raw = Buffer.from(bytes).toString("latin1");
  const pages = [...raw.matchAll(/<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)].map((m) => {
    assert.equal(Number(m[1]), m[2].length);
    return m[2];
  });
  return { raw, pages, words: pages.map((p) => [...p.matchAll(/\((.*?)(?<!\\)\) Tj/g)].map((m) => m[1].replace(/\\(.)/g, "$1"))) };
}

test("the leaflet is a sound PDF, every object where the table says", () => {
  const { raw, pages } = open(leaflet(chart, days, info));
  assert.ok(raw.startsWith("%PDF-1.4"));
  assert.ok(raw.endsWith("%%EOF\n"));
  const start = Number(raw.match(/startxref\n(\d+)/)[1]);
  assert.equal(raw.slice(start, start + 4), "xref");
  const table = [...raw.slice(start).matchAll(/^(\d{10}) 00000 n $/gm)].map((m) => Number(m[1]));
  table.forEach((at, i) => assert.equal(raw.slice(at, at + `${i + 1} 0 obj`.length), `${i + 1} 0 obj`));
  assert.equal(Number(raw.match(/\/Count (\d+)/)[1]), pages.length);
  assert.equal(raw.match(/\/Type \/Page /g).length, pages.length);
});

test("a week that runs into the new year names both of them", () => {
  const cover = (dates) => open(leaflet(knit(days.slice(0, dates.length)), dates.map((date, i) => ({ ...days[i], date })), info)).words[0].join(" ");
  assert.match(cover(["2026-12-31", "2027-01-01"]), /something, Dec 31, 2026 to Jan 1, 2027/);
  assert.match(cover(["2026-12-20", "2026-12-21"]), /something, Dec 20 to Dec 21, 2026/);
});

test("the four chart pages hold every stitch once, in the right yarn", () => {
  const { pages, words } = open(leaflet(chart, days, info));
  const charts = pages.filter((_, i) => words[i][0]?.startsWith("Chart, rows"));
  assert.equal(charts.length, 4);
  const seen = new Array(YARNS.length).fill(0);
  const cell = /([\d.]+ [\d.]+ [\d.]+) rg|[\d.]+ [\d.]+ 8\.6 6\.31 re f/g;
  for (const page of charts) {
    let colour = null;
    for (const m of page.matchAll(cell)) {
      if (m[1]) colour = m[1];
      else seen[YARNS.findIndex((y) => rgb(y.hex) === colour)]++;
    }
  }
  assert.deepEqual(seen, countYarn(chart));
  assert.equal(seen.reduce((a, b) => a + b, 0), WIDE * TALL - 534);
});

function unfold(text) {
  return text.replace(/\(([^)]+)\)x(\d+)/g, (_, pair, times) => Array(Number(times)).fill(pair).join(" ")).split(" ");
}

test("the written rows say the same as the chart, in the direction you knit them", () => {
  const names = letters(chart);
  const back = new Map([...names].map(([yarn, letter]) => [letter, yarn]));
  chart.rows.forEach((row, r) => {
    const line = writtenRow(chart, r, names);
    let stitches = 0;
    const flat = [];
    for (const part of line.text.match(/\[\d+ gone\]|\([^)]+\)x\d+|\d+[A-Z]/g)) {
      const gone = part.match(/^\[(\d+) gone\]$/);
      if (gone) flat.push(...Array(Number(gone[1])).fill(-1));
      else
        for (const run of unfold(part)) {
          const [, count, letter] = run.match(/^(\d+)([A-Z])$/);
          stitches += Number(count);
          flat.push(...Array(Number(count)).fill(back.get(letter)));
        }
    }
    if (r % 2 === 0) flat.reverse();
    assert.equal(line.stitches, liveStitches(r));
    assert.equal(stitches, liveStitches(r));
    assert.deepEqual(flat, [...row].map((yarn, c) => (isLive(r, c) ? yarn : -1)));
  });
});

test("the written rows reach the page and every one ends in its stitch count", () => {
  const { words } = open(leaflet(chart, days, info));
  const lines = words.filter((w) => w[0] === "Row by row").flatMap((w) => w);
  for (let r = 0; r < TALL; r++) {
    const at = lines.findIndex((w, i) => w === String(r + 1) && ["RS", "WS"].includes(lines[i + 1]));
    assert.ok(at >= 0, `row ${r + 1}`);
    assert.equal(lines[at + 1], r % 2 ? "WS" : "RS");
  }
});

test("the shopping list adds up and buys enough yarn", () => {
  const list = shopping(chart);
  assert.equal(list.reduce((sum, y) => sum + y.front, 0), countYarn(chart).reduce((a, b) => a + b, 0));
  assert.equal(list.reduce((sum, y) => sum + y.back, 0), WIDE * TALL - 4 * 42);
  let sleeve = 0;
  for (let r = 0; r < SLEEVE.rows; r++) sleeve += sleeveRow(r);
  assert.equal(list.reduce((sum, y) => sum + y.sleeves, 0), 2 * sleeve);
  for (const y of list) {
    assert.equal(y.stitches, y.front + y.back + y.sleeves);
    assert.ok(y.metres >= (y.stitches * LOOP_CM) / 100);
    assert.ok(y.balls * 125 >= y.metres);
  }
  const metres = list.reduce((sum, y) => sum + y.metres, 0);
  assert.ok(metres > 1100 && metres < 1700, `${metres} m`);
});

test("the sleeves grow by pairs and reach their width in time", () => {
  assert.equal(sleeveIncreases().length, (SLEEVE.top - SLEEVE.cuff) / 2);
  assert.equal(sleeveRow(0), SLEEVE.cuff);
  assert.equal(sleeveRow(SLEEVE.rows - 1), SLEEVE.top);
  assert.deepEqual(size(chart), { chest: 109, length: 60, full: 60, sleeve: 44, hem: 4.7 });
});

test("an unfinished sweater prints what is on the needles", () => {
  const some = days.slice(0, 2);
  const half = knit(some);
  const { words } = open(leaflet(half, some, info));
  assert.ok(words[0].some((w) => w.includes(`${TALL - half.rows.length} rows to go`)));
  assert.ok(words[1].some((w) => w.includes(`stops at row ${half.rows.length}`)));
  assert.doesNotThrow(() => leaflet(knit([]), [], info));
});

test("every yarn has its own mark for black and white printers", () => {
  assert.equal(new Set(YARNS.map((_, i) => symbol(i))).size, YARNS.length);
});

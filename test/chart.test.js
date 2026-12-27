import test from "node:test";
import assert from "node:assert/strict";
import { BODY, BUSY, HEM, PLAIN, QUIET, TALL, WEEK, WIDE, YOKE, bandRows, checkChoice, countYarn, isLive, knit, liveStitches, neckOpening, placeCommits, runs } from "../src/engine/chart.js";
import { readBack } from "../src/engine/readback.js";
import { MOTIFS } from "../src/engine/motifs.js";
import { wordWidth } from "../src/engine/letters.js";
import { KINDS, YARNS } from "../src/engine/yarn.js";

const kinds = Object.keys(KINDS);

export function week(counts, seed = 7) {
  let n = seed;
  const roll = (max) => (n = (n * 1103515245 + 12345) % 2147483648) % max;
  const motifs = [...MOTIFS.keys()];
  const wool = [["eggnog", "cranberry", "spruce"], ["basement", "butter", "heater"], ["antacid", "oldflame", "mothball"], ["bingo", "gelatin", "butter"], ["sofa", "toast", "mothball"], ["mothball", "dentist", "lipstick"], ["oldflame", "handmedown", "butter"]];
  const words = ["MOVED IN", "UP AT 3 AM", "OH, NO", "TESTS PASS", "RIP IT", "7 FIXES!", "GO TO BED"].map((w) => w.replace(",", "."));
  return counts.map((count, i) => ({
    date: `2026-12-${20 + i}`,
    commits: Array.from({ length: count }, () => ({ minute: roll(1440), kind: kinds[roll(kinds.length)], subject: "x", id: "abc1234" })).sort((a, b) => a.minute - b.minute),
    choice: { word: words[i], motif: motifs[(i * 5) % motifs.length], ground: wool[i][0], ink: wool[i][1], spark: wool[i][2], remark: "" },
  }));
}

test("a full week is always one hundred and eighty rows, whatever the week was like", () => {
  for (const counts of [[0, 0, 0, 0, 0, 0, 0], [30, 30, 30, 30, 30, 30, 30], [1, 0, 9, 0, 12, 3, 40], [8, 8, 8, 0, 8, 8, 8], [5, 5, 5, 5, 5, 5, 5]]) {
    const chart = knit(week(counts));
    assert.equal(chart.rows.length, TALL);
    assert.equal(chart.finished, true);
    assert.ok(chart.bands.reduce((sum, b) => sum + b.rows, 0) <= BODY);
  }
});

test("a band never takes rows that a later day will need", () => {
  for (let used = 0; used <= BODY; used++)
    for (let left = 1; left <= WEEK; left++) {
      if (BODY - used < PLAIN * left) continue;
      for (const count of [0, 1, 7, 8, 99]) {
        const rows = bandRows(count, used, left);
        assert.ok([QUIET, PLAIN, BUSY].includes(rows));
        assert.ok(BODY - used - rows >= PLAIN * (left - 1));
      }
    }
});

test("rows grow one day at a time and older rows never change", () => {
  const days = week([12, 3, 0, 9, 5, 8, 2]);
  let before = knit([]);
  assert.equal(before.rows.length, HEM);
  for (let i = 1; i <= WEEK; i++) {
    const now = knit(days.slice(0, i));
    before.rows.forEach((row, r) => assert.deepEqual(now.rows[r], row));
    assert.ok(now.rows.length > before.rows.length);
    before = now;
  }
});

test("every row counts the stitches it should, neck included", () => {
  const chart = knit(week([4, 10, 0, 2, 6, 1, 20]));
  let total = 0;
  chart.rows.forEach((row, r) => {
    assert.equal(row.length, WIDE);
    const live = runs(chart, r).filter((run) => run.yarn >= 0).reduce((sum, run) => sum + run.count, 0);
    assert.equal(live, liveStitches(r));
    assert.equal(live, WIDE - neckOpening(r));
    assert.equal(live, [...row].filter((_, c) => isLive(r, c)).length);
    total += live;
  });
  assert.equal(countYarn(chart).reduce((a, b) => a + b, 0), total);
  assert.equal(total, WIDE * TALL - 534);
  assert.equal(neckOpening(TALL - YOKE), 0);
  assert.equal(neckOpening(TALL - 1), 42);
});

test("no row outside the week's embroidery asks for more than three yarns", () => {
  const chart = knit(week([4, 10, 0, 2, 6, 1, 20]));
  const embroidered = new Set(chart.bands.flatMap((b) => b.marks.flatMap((m) => Array.from({ length: m.rows }, (_, i) => m.row + i))));
  chart.rows.forEach((row, r) => {
    if (!embroidered.has(r)) assert.ok(new Set(row).size <= 3, `row ${r}`);
  });
});

test("one commit is one stitch at the time it was made", () => {
  const commits = [0, 5, 11, 11, 719, 1439, 1439, 1439, 1439].map((minute) => ({ minute, kind: "fix" }));
  const places = placeCommits(commits);
  assert.deepEqual(places.map((p) => [p.col, p.level]), [[0, 0], [0, 1], [0, 2], [1, 0], [59, 0], [119, 0], [119, 1], [119, 2], [118, 0]]);
  const chart = knit([{ date: "2026-12-27", commits, choice: week([1])[0].choice }]);
  assert.equal(chart.bands[0].marks.filter((m) => m.cols === 1).length, commits.length);
});

test("a commit after midnight gets a bell and a decent hour does not", () => {
  const at = (minute) => ({ minute, kind: "feature" });
  const chart = knit([{ date: "2026-12-27", commits: [at(0), at(299), at(300), at(1439)], choice: week([1])[0].choice }]);
  assert.deepEqual(chart.bands[0].bells.map((b) => b.commit), [0, 1]);
});

test("the sweater can be read back: hours, kinds, words, motifs and yarn", () => {
  const counts = [12, 3, 0, 9, 5, 8, 2];
  const days = week(counts);
  const bands = readBack(knit(days).rows);
  assert.equal(bands.length, WEEK);
  bands.forEach((band, i) => {
    const { choice, commits } = days[i];
    assert.equal(band.word, choice.word);
    assert.equal(band.ground, choice.ground);
    assert.equal(band.ink, choice.ink);
    assert.equal(band.quiet, counts[i] === 0);
    if (!band.quiet) assert.equal(band.motif, choice.motif);
    assert.equal(band.commits.length, commits.length);
    assert.deepEqual(band.commits.map((c) => c.kind).sort(), commits.map((c) => c.kind).sort());
    band.commits.forEach((c, n) => assert.ok(Math.abs(c.minute - commits[n].minute) <= 24));
  });
});

test("every motif survives a trip through the wool", () => {
  for (const motif of MOTIFS.keys()) {
    const day = { date: "2026-12-27", commits: [{ minute: 600, kind: "fix" }], choice: { word: "OK", motif, ground: "eggnog", ink: "cranberry", spark: "spruce" } };
    const [band] = readBack(knit([day]).rows);
    assert.equal(band.motif, motif);
    assert.equal(band.word, "OK");
  }
});

test("a sweater on the needles reads as far as it was knitted", () => {
  const days = week([12, 3, 0, 9]);
  assert.deepEqual(readBack(knit(days).rows).map((b) => b.word), days.map((d) => d.choice.word));
  assert.deepEqual(readBack(knit([]).rows), []);
});

test("bad taste is fine but a chart nobody can knit is sent back", () => {
  const good = { word: "moved in", motif: "house", ground: "eggnog", ink: "cranberry", spark: "spruce" };
  assert.deepEqual(checkChoice(good).choice.word, "MOVED IN");
  assert.equal(checkChoice(good).ok, true);
  const bad = (patch, before) => checkChoice({ ...good, ...patch }, before).problems.join("; ");
  assert.match(bad({ word: "" }), /missing/);
  assert.match(bad({ word: "SUPERCALIFRAGILISTIC" }), /too long/);
  assert.match(bad({ word: "HI 🎄" }), /can only use/);
  assert.match(bad({ motif: "unicorn" }), /no motif/);
  assert.match(bad({ ground: "cashmere" }), /no yarn/);
  assert.match(bad({ ink: "mothball" }), /contrast/);
  assert.match(bad({ spark: "eggnog" }), /three different/);
  assert.match(bad({}, [{ word: "X", motif: "house", ground: "sofa" }]), /already on this sweater/);
  assert.match(bad({}, [{ word: "X", motif: "cat", ground: "eggnog" }]), /change the background/);
  assert.match(bad({}, [{ word: "MOVED IN", motif: "cat", ground: "sofa" }]), /already on this sweater/);
});

test("the longest word still fits between its edges", () => {
  assert.ok(checkChoice({ word: "WWWWWWWWW", motif: "cat", ground: "eggnog", ink: "cranberry", spark: "spruce" }).ok);
  assert.ok(wordWidth("WWWWWWWWW") <= WIDE - 24);
  assert.equal(new Set(YARNS.map((y) => y.name)).size, YARNS.length);
});

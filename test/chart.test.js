import test from "node:test";
import assert from "node:assert/strict";
import { BODY, BUSY, HEM, PLAIN, QUIET, TALL, WEEK, WIDE, YOKE, bandRows, checkChoice, contrast, countYarn, isLive, knit, liveStitches, markAt, neckOpening, placeCommits, runs, shade } from "../src/engine/chart.js";
import { readBack } from "../src/engine/readback.js";
import { MOTIFS } from "../src/engine/motifs.js";
import { wordWidth } from "../src/engine/letters.js";
import { YARNS } from "../src/engine/yarn.js";
import { week } from "./helpers.js";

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

test("a quiet word keeps a clean row between itself and the lifeline", () => {
  const { rows, bands: [band] } = knit(week([0]));
  const wools = (r) => new Set(rows[band.from + r]).size;
  assert.equal(band.rows, QUIET);
  assert.deepEqual([QUIET - 3, QUIET - 2, QUIET - 1].map(wools), [2, 1, 1]);
});

test("a day with no commits gets sheep and snow, and she can still read the word", () => {
  for (const word of ["ALL QUIET", "HELLO?", "NOT A PEEP", "ANYBODY?", "ZZZ", "WHO BROKE IT"])
    for (const ground of YARNS)
      for (const ink of YARNS) {
        const choice = { word, motif: "house", ground: ground.id, ink: ink.id, spark: YARNS.find((y) => y !== ground && y !== ink && contrast(ground.id, y.id) > 1.5).id };
        if (ground === ink || !checkChoice(choice).ok) continue;
        const { rows, bands: [band] } = knit([{ date: "2026-12-29", commits: [], choice }]);
        const [read, ...more] = readBack(rows);
        assert.deepEqual([read.word, read.quiet, read.ground, read.ink, more.length], [word, true, ground.id, ink.id, 0]);
        const margin = Math.floor((WIDE - wordWidth(word)) / 2);
        const sides = rows.slice(band.from + 1).map((row) => row.slice(0, margin));
        sides.forEach((side, r) => side.forEach((wool, c) => assert.equal(rows[band.from + 1 + r][WIDE - 1 - c], wool)));
        assert.ok(sides.some((side) => new Set(side).size > 1));
      }
});

test("what is left under the collar is candy and trees, never another day", () => {
  for (let quiet = 0; quiet <= WEEK; quiet++) {
    const chart = knit(week([0, 0, 0, 0, 0, 0, 0].map((_, i) => (i < quiet ? 0 : 5))));
    const used = chart.bands.reduce((sum, b) => sum + b.rows, HEM);
    assert.equal(readBack(chart.rows).length, WEEK);
    assert.equal(chart.rows.slice(used, TALL - YOKE).length, BODY + HEM - used);
    for (const row of chart.rows.slice(used, TALL - YOKE)) assert.ok(new Set(row).size <= 2);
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

test("every stitch tells its own commit, even in a crowd", () => {
  const minutes = [220, 221, 235, 248, 248, 249, 700, 701, 702, 703, 704, 715, 716];
  const day = { ...week([1])[0], commits: minutes.map((minute, i) => ({ id: String(i), minute, subject: `Commit ${i}`, kind: "fix" })) };
  const band = knit([day]).bands[0];
  assert.deepEqual(band.marks.map((m) => m.commit).sort((a, b) => a - b).filter((n, i, all) => n !== all[i - 1]), minutes.map((_, i) => i));
  for (const m of band.marks) for (let r = m.row; r < m.row + m.rows; r++) for (let c = m.col; c < m.col + m.cols; c++) assert.equal(markAt(band, r, c).commit, m.commit);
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

test("the shade she reads about is the shade the wool has", () => {
  assert.equal(shade("mothball"), "very light");
  assert.equal(shade("sofa"), "light");
  assert.equal(shade("midnight"), "very dark");
  for (const a of YARNS) for (const b of YARNS) if (shade(a.id) === "very light" && ["dark", "very dark"].includes(shade(b.id))) assert.ok(contrast(a.id, b.id) >= 2.4, `${a.id} on ${b.id}`);
});

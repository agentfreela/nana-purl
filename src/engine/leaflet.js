import { YARNS } from "./yarn.js";
import { eachBigStitch, wordWidth, BIG_TALL } from "./letters.js";
import { GAUGE, HEM, TALL, WIDE, isLive, isPurl, liveStitches, neckOpening, runs } from "./chart.js";
import { LOOP_CM, SLEEVE, longFloats, mainYarn, shopping, size, sleeveIncreases } from "./pattern.js";
import { Page, build, fold, textWidth } from "./pdf.js";

const INK = "#2A1A22";
const RED = "#C91F31";
const SOFT = "#8A7A80";
const RULE = "#D8CDBF";
const SYMBOLS = ["", ".", "x", "#", "/", "=", "+", "o", "~", "-", "v", "w", "%", "'", "^", ":", "z", "s", "@", "i"];

const day = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const shortDay = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const clock = (m) => `${Math.floor(m / 60) % 12 || 12}:${String(m % 60).padStart(2, "0")} ${m < 720 ? "am" : "pm"}`;

export function symbol(i) {
  return SYMBOLS[i];
}

const dark = (i) => !YARNS[i].light;

function knitWord(page, word, x, y, cw, ch, hex) {
  eachBigStitch(word, (i, j) => page.rect(x + i * cw, y + j * ch, cw * 0.94, ch * 0.92, hex));
}

function selvedge(page, y) {
  for (let i = 0; i < 68; i++) page.rect(i * 9, y, 4.5, 6, i % 2 ? "#1E7F47" : RED).rect(i * 9 + 4.5, y + 3, 4.5, 6, i % 2 ? RED : "#DF9F1C");
}

function footer(page, n, title) {
  page.line(40, 758, 572, 758, 0.5, RULE);
  page.text(40, 771, title, 7.5, { hex: SOFT }).text(572, 771, String(n), 7.5, { hex: SOFT, align: "right" });
}

function picture(page, chart, x, y, cw, ch) {
  chart.rows.forEach((_, r) => {
    let c = 0;
    for (const run of runs(chart, r)) {
      if (run.yarn >= 0) page.rect(x + c * cw, y + (TALL - 1 - r) * ch, run.count * cw + 0.15, ch + 0.15, YARNS[run.yarn].hex);
      c += run.count;
    }
  });
  for (const band of chart.bands) for (const b of band.bells) page.circle(x + (b.col + 0.5) * cw, y + (TALL - 0.5 - b.row) * ch, cw * 0.95, "#FAD54C", INK);
}

function cover(chart, days, info) {
  const page = new Page();
  selvedge(page, 0);
  const w = wordWidth("NANA PURL");
  knitWord(page, "NANA PURL", 306 - (w * 6) / 2, 44, 6, 4.4, RED);
  page.text(306, 116, `The ${info.title} sweater`, 17, { font: "F2", align: "center", hex: INK });
  const [began, ended] = [days[0], days.at(-1)].map((d) => d && [shortDay(d.date), d.date.slice(0, 4)]);
  const span = began ? `${began.join(", ").replace(`, ${ended[1]}`, "")} to ${ended.join(", ")}` : "";
  page.text(306, 134, `Knitted from the commits of ${info.repo}, ${span}`, 9.5, { align: "center", hex: SOFT });
  const cw = 3.62;
  const ch = cw * (GAUGE.stitches / GAUGE.rows);
  const x = 306 - (WIDE * cw) / 2;
  page.rect(x - 14, 152, WIDE * cw + 28, TALL * ch + 28, "#F6EBD6");
  picture(page, chart, x, 166, cw, ch);
  if (!chart.finished) page.text(306, 166 + (TALL - chart.rows.length) * ch - 12, `Still on the needles, ${TALL - chart.rows.length} rows to go`, 10, { align: "center", hex: SOFT });
  const s = size(chart);
  const y = 166 + TALL * ch + 40;
  const cells = [["CHEST", `${s.chest} cm`], ["LENGTH", `${s.full} cm`], ["SLEEVE", `${s.sleeve} cm`], ["GAUGE", `${GAUGE.stitches} sts x ${GAUGE.rows} rows = 10 cm`], ["NEEDLES", "4 mm, ribs on 3.5 mm"]];
  const at = [84, 168, 252, 352, 492];
  cells.forEach(([k, v], i) => page.text(at[i], y, k, 6.5, { font: "F2", hex: RED, align: "center" }).text(at[i], y + 13, v, 9, { font: "F2", align: "center" }));
  const legend = "Every coloured stitch in the thin blue and navy strips is one commit, placed at the time of day it was made.";
  page.text(306, y + 38, legend, 8.5, { align: "center", hex: SOFT });
  selvedge(page, 783);
  return page;
}

function materials(chart, info) {
  const page = new Page();
  page.text(40, 58, "What you need", 18, { font: "F2" });
  const list = shopping(chart);
  let y = 84;
  const cols = [66, 262, 316, 372, 440, 506, 572];
  ["YARN (DK, 50 g = 125 m)", "FRONT", "BACK", "SLEEVES", "STITCHES", "METRES", "BALLS"].forEach((h, i) => page.text(cols[i], y, h, 6.5, { font: "F2", hex: RED, align: i ? "right" : "left" }));
  page.line(40, y + 5, 572, y + 5, 0.8, INK);
  y += 20;
  for (const row of list) {
    page.rect(40, y - 9, 18, 12, YARNS[row.yarn].hex).text(49, y - 0.5, SYMBOLS[row.yarn], 7, { font: "F2", hex: dark(row.yarn) ? "#FFFFFF" : INK, align: "center" });
    [row.name, row.front, row.back, row.sleeves, row.stitches, row.metres, row.balls].forEach((v, i) => page.text(cols[i], y, i ? v.toLocaleString("en-US") : v, 9, { font: i === 0 || i === 5 ? "F2" : "F1", align: i ? "right" : "left" }));
    page.line(40, y + 5, 572, y + 5, 0.3, RULE);
    y += 16;
  }
  const sum = (k) => list.reduce((a, b) => a + b[k], 0);
  [["Total", 0], [sum("front"), 1], [sum("back"), 2], [sum("sleeves"), 3], [sum("stitches"), 4], [sum("metres"), 5], [sum("balls"), 6]].forEach(([v, i]) => page.text(cols[i], y, i ? v.toLocaleString("en-US") : v, 9, { font: "F2", align: i ? "right" : "left" }));
  y += 14;
  page.text(40, y, `Metres allow ${LOOP_CM.toFixed(2)} cm of yarn a stitch, the strands carried behind the work, and 15% for ends.`, 7.5, { hex: SOFT });
  y += 30;
  const done = chart.rows.length;
  const neck = neckOpening(TALL - 14);
  const bells = chart.bands.reduce((a, b) => a + b.bells.length, 0);
  const increases = sleeveIncreases();
  const steps = [
    ["Front", `With 3.5 mm needles and Canned Cranberry cast on ${WIDE} stitches. Work the ${HEM} rows of the hem in k2, p2 rib, following the stripes. Change to 4 mm needles and stockinette and follow the chart from row ${HEM + 1}. Odd rows are the right side and read from right to left, even rows are purled and read from left to right.`],
    ["Clock strips", "Knit the three rows of each strip in navy and blue only. The single coloured stitches are the commits. Sew them on afterwards in duplicate stitch, it is easier and looks the same."],
    ["Neck", chart.finished ? `On row ${TALL - 13} knit ${(WIDE - neck) / 2}, bind off ${neck}, knit ${(WIDE - neck) / 2}. Work each side by itself and follow the edge of the chart. Bind off the last ${liveStitches(TALL - 1) / 2} stitches of each shoulder.` : `This sweater stops at row ${done}. The neck starts on row ${TALL - 13}, once the week is over.`],
    ["Back", `The same as the front without pictures. Knit every row in the main yarn of that row, and bind off the middle ${neckOpening(TALL - 1)} stitches on row ${TALL - 3}.`],
    ["Sleeves, make two", `Cast on ${SLEEVE.cuff} stitches and rib ${SLEEVE.rib} rows. In stockinette add one stitch at each end on row ${increases[0]} and then every ${increases[1] - increases[0]} rows, ${increases.length} times in all, until there are ${SLEEVE.top}. Work even to row ${SLEEVE.rows} and bind off. The stripes follow the main yarn of front rows 1 to ${SLEEVE.rows}.`],
    ["Finishing", `Sew the shoulders, set in the sleeves flat, sew the sides. Pick up 100 stitches around the neck in Canned Cranberry and rib 8 rows.${bells ? ` Sew a jingle bell on each of the ${bells} marked stitches. Those are the commits made between midnight and five.` : ""}`],
  ];
  const catches = longFloats(chart).length;
  if (catches) steps.splice(2, 0, ["Long strands", `${catches} rows carry a yarn behind more than seven stitches. Twist it with the working yarn every five stitches so nobody catches a finger in it.`]);
  page.text(40, y, "How it goes together", 18, { font: "F2" });
  y += 22;
  for (const [head, body] of steps) {
    page.text(40, y, head, 9, { font: "F2", hex: RED });
    for (const line of fold(body, 9, 416)) {
      page.text(156, y, line, 9);
      y += 12.4;
    }
    y += 5;
  }
  return page;
}

function chartPage(chart, left, bottom, across, up) {
  const page = new Page();
  const x = 48;
  const cw = 8.6;
  const ch = cw * (GAUGE.stitches / GAUGE.rows);
  const top = 92;
  const last = Math.min(bottom + up, chart.rows.length);
  const tall = last - bottom;
  page.text(40, 52, `Chart, rows ${bottom + 1} to ${last}`, 15, { font: "F2" });
  page.text(572, 52, left ? "right half" : "left half", 10, { hex: SOFT, align: "right" });
  page.text(40, 68, `Stitches ${WIDE - left - across + 1} to ${WIDE - left}, counted from the right edge. A dash is a purl in the hem. A gold ring wants a bell.`, 8, { hex: SOFT });
  const bells = new Set(chart.bands.flatMap((b) => b.bells.map((s) => `${s.row}:${s.col}`)));
  const used = new Set();
  for (let r = bottom; r < last; r++) {
    const y = top + (last - 1 - r) * ch;
    for (let c = left; c < left + across; c++) {
      if (!isLive(r, c)) continue;
      const yarn = chart.rows[r][c];
      used.add(yarn);
      page.rect(x + (c - left) * cw, y, cw, ch, YARNS[yarn].hex);
    }
    for (let c = left; c < left + across; c++) {
      if (!isLive(r, c)) continue;
      const yarn = chart.rows[r][c];
      const cx = x + (c - left + 0.5) * cw;
      page.text(cx, y + ch * 0.74, isPurl(r, c) ? "-" : SYMBOLS[yarn] || " ", 4.6, { hex: dark(yarn) ? "#FFFFFF" : INK, align: "center" });
      if (bells.has(`${r}:${c}`)) page.circle(cx, y + ch / 2, 2.6, "#FAD54C", INK);
    }
  }
  for (let r = bottom; r <= last; r++) {
    const y = top + (last - r) * ch;
    page.line(x, y, x + across * cw, y, r % 10 === 0 ? 0.7 : 0.15, r % 10 === 0 ? INK : "#7A6A70");
    if (r < last) page.text(r % 2 ? x - 4 : x + across * cw + 4, y - 1.4, String(r + 1), 5.2, { hex: (r + 1) % 10 === 0 ? RED : SOFT, align: r % 2 ? "right" : "left", font: (r + 1) % 10 === 0 ? "F2" : "F1" });
  }
  for (let c = left; c <= left + across; c++) page.line(x + (c - left) * cw, top, x + (c - left) * cw, top + tall * ch, (WIDE - c) % 10 === 0 ? 0.7 : 0.15, (WIDE - c) % 10 === 0 ? INK : "#7A6A70");
  for (let c = left; c < left + across; c++) if ((WIDE - c) % 10 === 0) page.text(x + (c - left + 0.5) * cw, top + tall * ch + 9, String(WIDE - c), 6, { align: "center", hex: RED, font: "F2" });
  let ky = top + tall * ch + 32;
  let kx = 48;
  for (const yarn of [...used].sort((a, b) => a - b)) {
    const w = 30 + textWidth(YARNS[yarn].name, 8);
    if (kx + w > 572) {
      kx = 48;
      ky += 17;
    }
    page.rect(kx, ky - 8, 13, 10, YARNS[yarn].hex).text(kx + 6.5, ky - 0.8, SYMBOLS[yarn], 6, { hex: dark(yarn) ? "#FFFFFF" : INK, align: "center" });
    page.text(kx + 17, ky, YARNS[yarn].name, 8);
    kx += w;
  }
  return page;
}

export function letters(chart) {
  const used = [...new Set(chart.rows.flatMap((row) => [...row]))].sort((a, b) => a - b);
  return new Map(used.map((yarn, i) => [yarn, String.fromCharCode(65 + i)]));
}

function shorten(words) {
  const out = [];
  let i = 0;
  while (i < words.length) {
    let times = 1;
    while (words[i + 1] && words[i + 2 * times] === words[i] && words[i + 2 * times + 1] === words[i + 1]) times++;
    if (times > 2) {
      out.push(`(${words[i]} ${words[i + 1]})x${times}`);
      i += 2 * times;
    } else out.push(words[i++]);
  }
  return out.join(" ");
}

export function writtenRow(chart, r, names = letters(chart)) {
  const list = runs(chart, r);
  if (r % 2 === 0) list.reverse();
  return { row: r + 1, side: r % 2 ? "WS" : "RS", stitches: liveStitches(r), text: shorten(list.map((run) => (run.yarn < 0 ? `[${run.count} gone]` : `${run.count}${names.get(run.yarn)}`))) };
}

function writtenPages(chart) {
  const names = letters(chart);
  const pages = [];
  let page;
  let col = 0;
  let y = 0;
  const open = () => {
    page = new Page();
    pages.push(page);
    page.text(40, 52, "Row by row", 15, { font: "F2" });
    page.text(572, 52, "RS from right to left, WS from left to right. (1A 2B)x3 means three times over.", 8, { hex: SOFT, align: "right" });
    let kx = 40;
    let ky = 70;
    for (const [yarn, letter] of names) {
      const label = `${letter} ${YARNS[yarn].name}`;
      const w = textWidth(label, 7) + 22;
      if (kx + w > 572) {
        kx = 40;
        ky += 11;
      }
      page.rect(kx, ky - 6, 8, 7, YARNS[yarn].hex).text(kx + 11, ky, label, 7);
      kx += w;
    }
    page.top = ky + 18;
    page.line(40, ky + 6, 572, ky + 6, 0.5, RULE);
    col = 0;
    y = page.top;
  };
  open();
  chart.rows.forEach((_, r) => {
    const row = writtenRow(chart, r, names);
    const lines = fold(row.text, 6.6, 214);
    const need = lines.length * 7.8 + 2;
    if (y + need > 748) {
      if (col === 0) {
        col = 1;
        y = page.top;
      } else open();
    }
    const x = col ? 312 : 40;
    page.text(x + 18, y, String(row.row), 6.6, { font: "F2", align: "right", hex: RED }).text(x + 22, y, row.side, 5, { hex: SOFT });
    lines.forEach((line, i) => page.text(x + 34, y + i * 7.8, line, 6.6));
    page.text(x + 260, y, String(row.stitches), 6.6, { align: "right", hex: SOFT });
    y += need;
  });
  return pages;
}

function storyPages(chart, days) {
  const pages = [];
  let page;
  let y;
  const open = () => {
    page = new Page();
    pages.push(page);
    page.text(40, 52, "Which stitch is which day", 15, { font: "F2" });
    y = 78;
  };
  open();
  chart.bands.forEach((band, i) => {
    const d = days[i];
    const said = fold(d.remark || "", 10, 480);
    const strip = band.marks.filter((m) => m.cols === 1);
    if (y + 44 + said.length * 13 + Math.min(strip.length, 3) * 10 > 740) open();
    page.rect(40, y - 9, 6, 26 + said.length * 13, YARNS[mainYarn(chart.rows[band.from + 5] ?? chart.rows[band.from + 1])].hex);
    page.text(54, y, day(d.date), 11, { font: "F2" }).text(572, y, `rows ${band.from + 1} to ${band.from + band.rows}`, 8, { hex: SOFT, align: "right" });
    y += 15;
    for (const line of said) {
      page.text(54, y, line, 10, { hex: RED });
      y += 13;
    }
    y += 1;
    for (const mark of strip) {
      if (y > 744) open();
      const c = d.commits[mark.commit];
      const late = band.bells.some((b) => b.commit === mark.commit);
      page.text(108, y, clock(c.minute), 7.5, { align: "right", hex: late ? RED : INK, font: late ? "F2" : "F1" });
      page.text(116, y, fold(c.subject, 7.5, 350)[0], 7.5);
      page.text(572, y, `row ${mark.row + 1}, stitch ${WIDE - mark.col}${late ? ", bell" : c.eve ? ", the night before" : ""}`, 7, { align: "right", hex: SOFT });
      y += 10;
    }
    y += 16;
  });
  return pages;
}

export function leaflet(chart, days, info) {
  const pages = [cover(chart, days, info), materials(chart, info)];
  for (let bottom = 0; bottom < chart.rows.length; bottom += 90) for (const left of [0, 60]) pages.push(chartPage(chart, left, bottom, 60, 90));
  pages.push(...writtenPages(chart));
  if (days.length) pages.push(...storyPages(chart, days));
  const title = `Nana Purl, the ${info.title} sweater`;
  pages.forEach((page, i) => i && footer(page, i + 1, title));
  return build(pages, { title, author: "Nana Purl" });
}

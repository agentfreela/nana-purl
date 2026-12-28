import { WEEK, knit } from "../engine/chart.js";
import { readBack } from "../engine/readback.js";
import { readDay } from "../engine/day.js";
import { inHerSleep } from "../engine/habits.js";
import { addDays, localTime } from "../engine/when.js";
import { lookAt, openIssue } from "./github.js";
import { Basket, judge } from "./permission.js";
import { think } from "./nana.js";

const NTH = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const minutes = (text) => text.split(":").reduce((h, m) => Number(h) * 60 + Number(m));

export function dueDates({ castOn, done, now, zone, bedtime, early = false }) {
  const local = localTime(now, zone);
  const last = early || local.minute >= minutes(bedtime) ? local.date : addDays(local.date, -1);
  const dates = [];
  for (let i = done; i < WEEK; i++) {
    const date = addDays(castOn, i);
    if (date > last) break;
    dates.push(date);
  }
  return dates;
}

export async function openHouse({ config, memory, lines, lifeline, door, build = "dev", now = Date.now, models, patience }) {
  const sweaters = new Map();
  const closet = await memory.read("closet", []);
  for (const plan of [...config.sweaters, ...closet]) {
    const kept = await memory.read(`sweater-${plan.slug}`, { days: [], changed: 0 });
    sweaters.set(plan.slug, { ...plan, ...kept });
  }
  let events = [];
  let working = null;
  let glance = null;

  const save = (s) => {
    s.changed = now();
    return memory.write(`sweater-${s.slug}`, { days: s.days, changed: s.changed });
  };

  async function castOnNext(s) {
    const castOn = addDays(s.castOn, WEEK);
    const own = [...sweaters.values()].filter((o) => !o.gift && o.repo === s.repo);
    if (s.gift || s.days.length < WEEK || own.some((o) => o.castOn >= castOn)) return;
    const slug = NTH[own.length] ?? `week-${own.length + 1}`;
    closet.push({ slug, title: slug, repo: s.repo, castOn });
    await memory.write("closet", closet);
    sweaters.set(slug, { ...closet.at(-1), days: [], changed: 0 });
  }

  async function rip({ slug, date }) {
    const s = sweaters.get(slug);
    const day = s?.days.at(-1);
    if (!day || day.date !== date) throw new Error("that band is not on top any more");
    const line = day.lifeline;
    const untouched = [...sweaters.values()].every((o) => o === s || o.changed <= (line?.at ?? 0));
    if (line?.id && line.build === build && untouched) {
      setTimeout(() => lifeline.pull(line.id).catch(() => byHand(s)), 400);
      return { ripped: date, lifeline: line.id };
    }
    await byHand(s);
    return { ripped: date, lifeline: null };
  }

  async function byHand(s) {
    s.days.pop();
    await save(s);
  }

  async function postNote({ title, body }) {
    const note = await openIssue(lines.github, { repo: config.home, title, body });
    return { ...note, title };
  }

  const basket = new Basket({
    items: await memory.read("basket", []),
    now,
    door,
    save: (items) => memory.write("basket", items),
    async perform(action, details) {
      if (action === "rip_back") return rip(details);
      if (action !== "leave_note") throw new Error("nobody taught her that");
      const note = await postNote(details);
      const own = [...sweaters.values()].filter((o) => o.repo === config.home && o.days.length);
      const s = own.find((o) => o.days.some((d) => d.date === details.date)) ?? own.at(-1);
      const day = s?.days.find((d) => d.date === details.date) ?? s?.days.at(-1);
      if (day) {
        day.note = note;
        await save(s);
      }
      return note;
    },
  });

  async function afterBed(s, date) {
    const eve = addDays(date, -1);
    const knitted = [...sweaters.values()].filter((o) => !o.gift && o.repo === s.repo).flatMap((o) => o.days).find((d) => d.date === eve);
    if (s.gift || !knitted) return [];
    const known = new Set(knitted.commits.map((c) => c.id));
    const all = await readDay(lines.github, { repo: s.repo, date: eve, tz: config.zone });
    return all.filter((c) => !known.has(c.id)).map((c) => ({ ...c, eve: true }));
  }

  async function knitDay(s, date, tell, throat) {
    const day = { date, commits: [], choice: null, remark: "", by: "nana", note: null, lifeline: null };
    const [today, eve] = await Promise.all([readDay(lines.github, { repo: s.repo, date, tz: config.zone }), afterBed(s, date)]);
    day.commits = [...eve, ...today];
    tell({ kind: "read", date, count: today.length, first: today[0]?.minute ?? null, last: today.at(-1)?.minute ?? null, eve: eve.length });
    const tied = await lifeline.tie(`Before ${date}, ${s.slug}`);
    if (tied.id) day.lifeline = { id: tied.id, at: now(), build };
    tell({ kind: "lifeline", id: tied.id, ms: tied.ms ?? null });
    const bands = readBack(knit(s.days).rows);
    const home = s.repo === config.home;
    try {
      const made = await think({
        line: lines.model,
        date,
        repo: s.repo,
        commits: day.commits,
        bands,
        models,
        patience,
        throat,
        home,
        onEvent: tell,
        look: (id) => lookAt(lines.github, { repo: s.repo, id }),
        async note(details) {
          const ruling = judge("leave_note", details, { commits: day.commits, repo: s.repo, home: config.home, notesTonight: day.note ? 1 : 0 });
          if (ruling.verdict === "never") return { problem: ruling.why };
          if (ruling.verdict === "ask") {
            await basket.put("leave_note", { ...details, date }, ruling.why);
            tell({ kind: "ask", action: "leave_note", title: details.title, why: ruling.why });
            return { waiting: true, why: ruling.why };
          }
          day.note = await postNote(details);
          tell({ kind: "note", title: details.title, url: day.note.url, why: ruling.why });
          return { left: true };
        },
        async ripBack(why) {
          const top = s.days.at(-1);
          if (!top) return { problem: "there is nothing below today" };
          const ruling = judge("rip_back");
          await basket.put("rip_back", { slug: s.slug, date: top.date }, why || ruling.why);
          tell({ kind: "ask", action: "rip_back", date: top.date, why });
          return { waiting: true, why: ruling.why };
        },
      });
      Object.assign(day, made);
    } catch (error) {
      Object.assign(day, inHerSleep({ commits: day.commits, bands }));
      tell({ kind: "dozed", why: error.message.slice(0, 120) });
      tell({ kind: "pick", ...day.choice, remark: day.remark });
    }
    s.days.push(day);
    const chart = knit(s.days);
    const band = chart.bands.at(-1);
    tell({ kind: "knit", slug: s.slug, date, from: band.from, rows: band.rows, stitches: band.rows * chart.wide, finished: chart.finished });
    day.knitted = now();
    return day;
  }

  async function wake({ reason = "alarm", early = false, only } = {}) {
    if (working) return working;
    const started = now();
    events = [];
    const tell = (event) => events.push({ t: now() - started, ...event });
    const throat = {};
    working = (async () => {
      tell({ kind: "wake", reason });
      let knitted = 0;
      for (const s of sweaters.values()) {
        if (only && s.slug !== only) continue;
        for (const date of dueDates({ castOn: s.castOn, done: s.days.length, now: now(), zone: config.zone, bedtime: config.bedtime, early })) {
          const first = events.length;
          try {
            const day = await knitDay(s, date, tell, throat);
            day.log = events.slice(first);
            await save(s);
            knitted++;
          } catch (error) {
            tell({ kind: "trouble", why: error.message.slice(0, 160) });
            break;
          }
        }
        await castOnNext(s);
      }
      tell({ kind: "sleep", knitted });
      return { knitted };
    })();
    try {
      return await working;
    } finally {
      working = null;
    }
  }

  async function peek() {
    if (glance && now() - glance.at < 60_000) return glance;
    const s = [...sweaters.values()].find((o) => o.repo === config.home) ?? [...sweaters.values()][0];
    const local = localTime(now(), config.zone);
    const commits = await readDay(lines.github, { repo: s.repo, date: local.date, tz: config.zone });
    glance = { at: now(), date: local.date, minute: local.minute, count: commits.length, last: commits.at(-1) ?? null };
    return glance;
  }

  function view() {
    return {
      zone: config.zone,
      bedtime: config.bedtime,
      home: config.home,
      show: config.show ?? ([...sweaters.values()].find((s) => s.days.length) ?? config.sweaters[0]).slug,
      busy: Boolean(working),
      sweaters: [...sweaters.values()].map(({ slug, title, repo, castOn, gift, days }) => ({ slug, title, repo, castOn, gift: Boolean(gift), days: days.map(({ lifeline: tied, ...d }) => ({ ...d, lifeline: tied?.id ?? null })) })),
      waiting: basket.waiting().map(({ id, action, details, why, at }) => ({ id, action, details, why, at })),
    };
  }

  return { wake, peek, view, basket, sweaters, events: () => ({ busy: Boolean(working), events }), judge };
}

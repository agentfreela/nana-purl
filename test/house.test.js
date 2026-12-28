import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { createLines } from "../src/agent/connectors.js";
import { dueDates, openHouse } from "../src/agent/house.js";
import { createLifeline } from "../src/agent/lifeline.js";
import { createMemory } from "../src/agent/memory.js";
import { createNaps } from "../src/agent/naps.js";
import { hasKey, turnOut } from "../src/agent/purse.js";
import { addDays } from "../src/engine/when.js";
import { takePortrait } from "../src/portrait.js";
import { createApp, loadShelf } from "../src/server.js";

const NY = "America/New_York";
const config = { home: "a/home", zone: NY, bedtime: "23:45", sweaters: [{ slug: "first", title: "first", repo: "a/home", castOn: "2026-12-26" }, { slug: "gift", title: "gift", repo: "b/theirs", castOn: "2026-12-27", gift: true }] };
const night = Date.parse("2026-12-28T04:46:00Z");
const picks = [["GO TO BED", "owl", "midnight", "butter", "antacid"], ["A HEM", "sheep", "eggnog", "cranberry", "spruce"], ["HELLO", "gift", "sofa", "toast", "mothball"], ["FOUR", "tree", "mothball", "spruce", "cranberry"]];

const ticking = (from) => () => from++;

async function world({ now = ticking(night), wants = [], pulled = [], late = true, pushes } = {}) {
  const asked = [];
  const issues = [];
  let turn = 0;
  const reply = (status, body) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
  const fetch = async (url, init = {}) => {
    if (url.endsWith("/list")) return reply(200, { connections: [{ upstream_host: "api.github.com", gateway_base_url: "http://gw/github", access_policy: { allowed_endpoints: ["/repos/a/home/commits*"] }, display_name: "github" }, { upstream_host: "generativelanguage.googleapis.com", gateway_base_url: "http://gw/gemini", access_policy: { allowed_endpoints: [] }, display_name: "gemini" }] });
    asked.push(`${init.method} ${url}`);
    if (url.includes("/issues")) {
      issues.push(JSON.parse(init.body));
      return reply(201, { html_url: "https://github.com/a/home/issues/1", number: 1 });
    }
    if (url.includes("/commits?")) {
      const since = new URL(url).searchParams.get("since");
      const until = new URL(url).searchParams.get("until");
      if (pushes) return reply(200, pushes.filter((c) => c.at >= since && c.at <= until && Date.parse(c.at) <= now()).map((c) => ({ sha: c.id.repeat(40), parents: [{}], commit: { message: c.id, committer: { date: c.at } } })));
      const at = new Date(Date.parse(since) + (late ? 192 : 600) * 60e3).toISOString();
      return reply(200, [{ sha: "a".repeat(40), parents: [{}], commit: { message: "Fix the sleeve", committer: { date: at } } }]);
    }
    if (url.includes("gemini")) {
      const [word, motif, ground, ink, spark] = picks[turn++ % picks.length];
      const parts = [{ functionCall: { name: "knit_day", args: { word, motif, ground, ink, spark, remark: "Well, well." } } }, ...wants.map((w) => ({ functionCall: w }))];
      return reply(200, { candidates: [{ content: { role: "model", parts: turn % 2 ? parts : [{ text: "Night." }] } }] });
    }
    return reply(403, {});
  };
  const dir = await mkdtemp(path.join(tmpdir(), "nana-"));
  const memory = createMemory(dir);
  let ties = 0;
  const lifeline = { tie: async () => ({ id: `v${++ties}`, ms: 3 }), pull: async (id) => pulled.push(id), stayUp: async () => {}, rest: async () => {} };
  const lines = createLines({ fetch, gateway: "http://gw" });
  const open = (more) => openHouse({ config, memory, lines, lifeline, door: (w) => w === "gingersnap", build: "b1", now, models: ["m"], patience: { rounds: 1, timeout: 1000, rest: 1 }, ...more });
  return { house: await open(), open, asked, issues, dir, memory, lines, fetch, pulled };
}

test("a day is due at bedtime and not a minute before, and missed nights catch up", () => {
  const at = (iso, done = 0, early = false) => dueDates({ castOn: "2026-12-27", done, now: Date.parse(iso), zone: NY, bedtime: "23:45", early });
  assert.deepEqual(at("2026-12-28T04:44:00Z"), []);
  assert.deepEqual(at("2026-12-28T04:45:00Z"), ["2026-12-27"]);
  assert.deepEqual(at("2026-12-28T04:45:00Z", 1), []);
  assert.deepEqual(at("2026-12-30T12:00:00Z"), ["2026-12-27", "2026-12-28", "2026-12-29"]);
  assert.deepEqual(at("2026-12-27T20:00:00Z", 0, true), ["2026-12-27"]);
  assert.equal(at("2027-03-01T12:00:00Z").length, 7);
});

test("one alarm knits every day that is due, writes it down and survives a restart", async () => {
  const w = await world();
  assert.deepEqual(await w.house.wake(), { knitted: 3 });
  const view = w.house.view();
  assert.deepEqual(view.sweaters.map((s) => s.days.map((d) => d.date)), [["2026-12-26", "2026-12-27"], ["2026-12-27"]]);
  assert.equal(view.sweaters[0].days[0].commits[0].minute, 192);
  assert.deepEqual((await w.open()).view().sweaters, view.sweaters);
  assert.deepEqual(await w.house.wake(), { knitted: 0 });
  assert.deepEqual(w.house.events().events.map((e) => e.kind), ["wake", "sleep"]);
});

test("when the week is over she casts on the next sweater and keeps the old one", async () => {
  const w = await world({ now: ticking(Date.parse("2027-01-05T04:50:00Z")) });
  await w.house.wake();
  const own = () => w.house.view().sweaters.filter((s) => !s.gift).map((s) => [s.slug, s.castOn, s.days.length]);
  const all = own();
  assert.deepEqual(all.map(([slug]) => slug), ["first", "second"]);
  assert.equal(all[0][2], 7);
  assert.equal(all[1][1], addDays(all[0][1], 7));
  assert.equal(all[1][2], dueDates({ castOn: all[1][1], done: 0, now: Date.parse("2027-01-05T04:50:00Z"), zone: NY, bedtime: "23:45" }).length);
  assert.ok(all[1][2] > 0 && all[1][2] < 7);
  assert.equal(w.house.view().sweaters.filter((s) => s.gift).length, 1);
  await w.house.wake();
  assert.deepEqual(own(), all);
  const again = await w.open();
  assert.deepEqual(again.view().sweaters.filter((s) => !s.gift).map((s) => [s.slug, s.castOn, s.days.length]), all);
});

test("what comes in after bedtime goes into the next band, once", async () => {
  let at = night;
  const pushes = [{ id: "a", at: "2026-12-27T20:00:00Z" }, { id: "b", at: "2026-12-28T04:50:00Z" }, { id: "c", at: "2026-12-28T15:00:00Z" }];
  const w = await world({ now: () => at, pushes });
  const own = () => w.house.view().sweaters[0].days.map((d) => d.commits.map((c) => `${c.id[0]}${c.eve ? " eve" : ""} ${c.minute}`));
  await w.house.wake({ only: "first" });
  assert.deepEqual(own().at(-1), ["a 900"]);
  at += 864e5;
  await w.house.wake({ only: "first" });
  assert.deepEqual(own().at(-1), ["b eve 1430", "c 600"]);
  const read = w.house.events().events.find((e) => e.kind === "read");
  assert.deepEqual([read.count, read.first, read.eve], [1, 600, 1]);
  at += 864e5;
  await w.house.wake({ only: "first" });
  assert.deepEqual(own().at(-1), []);
});

test("late at night the note goes up at once, in her own house only", async () => {
  const w = await world({ wants: [{ name: "leave_note", args: { title: "Bed", body: "It was 3:12. Nana" } }] });
  await w.house.wake();
  assert.deepEqual(w.issues, [{ title: "Bed", body: "It was 3:12. Nana" }, { title: "Bed", body: "It was 3:12. Nana" }]);
  assert.ok(w.asked.filter((a) => a.startsWith("POST") && a.includes("/issues")).every((a) => a.includes("/repos/a/home/issues")));
  assert.equal(w.house.view().sweaters[1].days[0].note, null);
});

test("by day the same note waits for a yes", async () => {
  const w = await world({ late: false, wants: [{ name: "leave_note", args: { title: "Eat", body: "Soup. Nana" } }] });
  await w.house.wake({ only: "first" });
  assert.deepEqual(w.issues, []);
  const [item] = w.house.view().waiting;
  assert.equal(item.action, "leave_note");
  assert.equal((await w.house.basket.answer(item.id, true, "wrong")).ok, false);
  assert.deepEqual(w.issues, []);
  assert.equal((await w.house.basket.answer(item.id, true, "gingersnap")).ok, true);
  assert.deepEqual(w.issues, [{ title: "Eat", body: "Soup. Nana" }]);
  assert.equal(w.house.view().sweaters[0].days.find((d) => d.date === item.details.date).note.number, 1);
});

test("ripping back pulls the lifeline when only this sweater changed since", async () => {
  const w = await world();
  await w.house.wake({ only: "first" });
  const put = (date) => w.house.basket.put("rip_back", { slug: "first", date }, "");
  const stale = await put("2026-12-26");
  assert.match((await w.house.basket.answer(stale.id, true, "gingersnap")).problem, /not on top/);
  const item = await put("2026-12-27");
  const done = await w.house.basket.answer(item.id, true, "gingersnap");
  assert.deepEqual(done.item.result, { ripped: "2026-12-27", lifeline: "v2" });
  await new Promise((r) => setTimeout(r, 450));
  assert.deepEqual(w.pulled, ["v2"]);
});

test("when another sweater moved on, the yarn comes out by hand and only from this one", async () => {
  const w = await world();
  await w.house.wake();
  const item = await w.house.basket.put("rip_back", { slug: "first", date: "2026-12-27" }, "");
  const done = await w.house.basket.answer(item.id, true, "gingersnap");
  assert.equal(done.item.result.lifeline, null);
  assert.deepEqual(w.house.view().sweaters.map((s) => s.days.length), [1, 1]);
  assert.deepEqual((await w.open()).view().sweaters.map((s) => s.days.length), [1, 1]);
  assert.deepEqual(w.pulled, []);
});

test("a dead phone line knits nothing, a dead voice knits in its sleep", async () => {
  const dead = await world();
  dead.lines.github.call = async () => { throw new Error("no dial tone"); };
  assert.deepEqual(await dead.house.wake(), { knitted: 0 });
  assert.ok(dead.house.events().events.some((e) => e.kind === "trouble"));
  const mute = await world();
  mute.lines.model.call = async () => ({ status: 503, body: {} });
  assert.deepEqual(await mute.house.wake({ only: "first" }), { knitted: 2 });
  assert.equal(mute.house.view().sweaters[0].days[0].by, "sleep");
});

test("the voice that answers first stays with her until morning", async () => {
  const w = await world();
  const call = w.lines.model.call;
  const tried = [];
  w.lines.model.call = async (method, url, body) => {
    tried.push(url.match(/models\/(\w+)/)[1]);
    return tried.at(-1) === "hoarse" ? { status: 503, body: {} } : call(method, url, body);
  };
  const house = await w.open({ models: ["hoarse", "clear"] });
  assert.deepEqual(await house.wake({ only: "first" }), { knitted: 2 });
  assert.deepEqual(tried, ["hoarse", "clear", "clear", "clear", "clear"]);
});

test("the lifeline waits its turn and gives up politely", async () => {
  const seen = [];
  const busy = createLifeline({ wait: async (ms) => seen.push(ms), run: async () => (seen.length < 2 ? { ok: false, problem: "sprite_operation_in_progress" } : { ok: true, body: { id: "cp:abc:v7" } }) });
  assert.equal((await busy.tie("x")).id, "v7");
  assert.equal(seen.length, 2);
  const none = createLifeline({ run: async () => ({ ok: false, problem: "not a sprite" }) });
  assert.deepEqual(await none.tie("x"), { id: null, problem: "not a sprite" });
});

test("naps are counted from the jumps in the clock", async () => {
  let at = 0;
  const naps = createNaps({ memory: { write: async () => {} }, now: () => at, start: null });
  for (let i = 0; i < 10; i++) naps.tick((at += 1000));
  at += 3600e3;
  naps.tick();
  assert.deepEqual(naps.view(), { asleep: 3600e3, awake: 10_000, wakes: 1, since: 0, last: 3600e3 });
});

test("her purse is turned out for real", async () => {
  const w = await world();
  const clean = await turnOut({ dirs: [w.dir, "src"], env: { HOME: "/x" }, lines: w.lines, fetch: async () => { throw new Error("shut"); } });
  assert.deepEqual([clean.found, clean.refused, clean.outside, clean.phones.length], [[], 403, "shut", 2]);
  assert.ok(clean.files > 10);
  const fake = ["ghp", "a".repeat(36)].join("_");
  assert.equal(hasKey(`x ${fake} y`), true);
  await w.memory.write("oops", { token: fake });
  const caught = await turnOut({ dirs: [w.dir], env: { TOKEN: fake }, lines: w.lines, fetch: async () => ({}) });
  assert.deepEqual(caught.found.sort(), ["oops.json", "the TOKEN variable"]);
  assert.ok(!JSON.stringify(caught).includes(fake));
  assert.equal(caught.outside, "open");
});

test("the front door serves the page, the pattern and nothing else", async (t) => {
  const w = await world();
  await w.house.wake();
  const { shelf, build } = await loadShelf();
  const naps = { view: () => ({ asleep: 1 }) };
  const server = createServer(createApp({ house: w.house, naps, shelf, build, purse: async () => ({ files: 1 }) }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const at = `http://127.0.0.1:${server.address().port}`;
  const get = (p, init) => fetch(at + p, init);
  const home = await get("/");
  assert.equal(home.status, 200);
  assert.match(home.headers.get("content-security-policy"), /default-src 'self'/);
  assert.equal((await get("/engine/chart.js")).headers.get("content-type"), "text/javascript; charset=utf-8");
  for (const p of ["/../package.json", "/state/door.json", "/src/server.js", "/engine/../server.js", "/pattern/nobody.pdf"]) assert.equal((await get(p)).status, 404, p);
  const pdf = Buffer.from(await (await get("/pattern/gift.pdf")).arrayBuffer()).toString("latin1");
  assert.ok(pdf.startsWith("%PDF"));
  const state = await (await get("/api/sweaters")).json();
  assert.equal(state.sweaters.length, 2);
  assert.ok(!JSON.stringify(state).includes("hash"));
  const post = (p, body) => get(p, { method: "POST", body: JSON.stringify(body) }).then((r) => r.json());
  assert.equal((await post("/api/rip", { slug: "first", word: "nope" })).ok, false);
  assert.equal(w.house.view().sweaters[0].days.length, 2);
  assert.equal((await post("/api/rip", { slug: "first", word: "gingersnap" })).ok, true);
  assert.equal(w.house.view().sweaters[0].days.length, 1);
  assert.equal((await get("/ring", { method: "POST" })).status, 404);
  assert.equal(JSON.parse(await readFile(path.join(w.dir, "sweater-first.json"), "utf8")).days.length, 1);
});

test("her portrait is the whole room in plain files", async (t) => {
  const w = await world();
  await w.house.wake();
  const { shelf, build } = await loadShelf();
  const server = createServer(createApp({ house: w.house, naps: { view: () => ({}) }, shelf, build, purse: async () => ({ files: 7, found: [] }) }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const out = path.join(w.dir, "portrait");
  await takePortrait({ door: `http://127.0.0.1:${server.address().port}/`, out, site: "https://example.org/nana/", now: Date.UTC(2027, 0, 3, 3) });
  const room = JSON.parse(await readFile(path.join(out, "api/sweaters"), "utf8"));
  assert.deepEqual([room.portrait, room.waiting, room.sweaters.length], ["2027-01-02", [], 2]);
  assert.equal(JSON.parse(await readFile(path.join(out, "api/purse"), "utf8")).files, 7);
  for (const { slug } of room.sweaters) assert.ok((await readFile(path.join(out, `pattern/${slug}.pdf`), "latin1")).startsWith("%PDF"));
  const page = await readFile(path.join(out, "index.html"), "utf8");
  assert.match(page, /https:\/\/example\.org\/nana\/card\.jpg/);
  for (const name of ["index.html", "app.js", "scene.js", "quilt.js", "tray.js"]) assert.doesNotMatch(await readFile(path.join(out, name), "utf8"), /(from|href|src|import\()\s*=?\s*["']\//, name);
});

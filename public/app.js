import { HEM, TALL, WIDE, knit } from "./engine/chart.js";
import { readDays } from "./engine/day.js";
import { inHerSleep } from "./engine/habits.js";
import { addDays, localTime } from "./engine/when.js";
import { KINDS, yarn } from "./engine/yarn.js";
import { ASPECT, createFabric, createRoom } from "./fabric.js";
import { bellAt, BUTTONS, crimped, curl, furnish, hang, measure, plan, seat, sewButtons, snore, speak, wind, workingYarn } from "./scene.js";
import { TUNE_LONG, createBand, record } from "./sound.js";
import { Quilt } from "./quilt.js";
import { THINGS } from "./tray.js";

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const film = query.has("film");
const calm = !film && matchMedia("(prefers-reduced-motion: reduce)").matches;
const canvas = $("room");
const fabric = createFabric(canvas);

const heard = [];
const band = createBand(film ? (name, options) => heard.push({ at: clock.now / 1000, name, options }) : null);

const clock = { now: 0, timers: [] };
const beat = (ms) => new Promise((done) => clock.timers.push({ at: clock.now + (calm ? Math.min(ms, 400) : ms), done }));
const errands = new Set();
const errand = (promise) => {
  if (film) {
    errands.add(promise);
    promise.catch(() => {}).then(() => errands.delete(promise));
  }
  return promise;
};
const settle = async () => {
  while (errands.size) await Promise.allSettled([...errands]);
  await new Promise((done) => setTimeout(done, 0));
};

let p, base, room, quilt, house, slug;
let dirty = true;
let turn = 0;
let quietSince = 0;
const act = { lamp: 0, want: 0, eyes: "shut", mouth: "shut", brow: 0, needle: 0, tail: 0, wink: false, ringing: false, beat: 0, zzz: 1, asleep: true, hover: null, pressed: null, talk: null, busy: false, lens: null, free: null, minute: 720, party: 0, rows: HEM, part: null, lift: 0, tied: null, tag: "" };
const blank = { slug: "", days: [], chart: knit([]) };

const paintLater = () => (dirty = true);
const set = (changes) => {
  for (const key in changes) if (act[key] !== changes[key]) dirty = true;
  Object.assign(act, changes);
};

const api = (path, body) => errand(fetch(path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then((res) => res.json()));
const pause = (ms) => errand(new Promise((done) => setTimeout(done, ms)));

const plural = (n, word, many = `${word}s`) => `${n.toLocaleString("en-US")} ${n === 1 ? word : many}`;
const small = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const spell = (n) => small[n] ?? String(n);
const capital = (text) => text[0].toUpperCase() + text.slice(1);
const oclock = (minute) => `${Math.floor(minute / 60) % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${minute < 720 ? "am" : "pm"}`;
const dayName = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
const quoted = (subject) => `"${subject}${/[.!?]$/.test(subject) ? "" : "."}"`;
const dayWords = (date) => `${dayName(date)} ${Number(date.slice(8))}`;
const howLong = (ms) => {
  const minutes = Math.round(ms / 60000);
  if (minutes < 1) return `${Math.max(1, Math.round(ms / 1000))} seconds`;
  if (minutes < 90) return plural(minutes, "minute");
  if (minutes < 2880) return `${plural(Math.floor(minutes / 60), "hour")}${minutes % 60 ? ` and ${plural(minutes % 60, "minute")}` : ""}`;
  return `${Math.round(minutes / 1440)} days`;
};
const minuteIn = (zone, at = Date.now()) => {
  const [h, m] = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone }).format(at).split(":");
  return Number(h) * 60 + Number(m);
};

const QUIPS = {
  feature: "Something new, so it got the lime.",
  fix: "A mend. Cranberry, like everything you ever spilled.",
  docs: "You wrote something down. White, so people can read it.",
  test: "You checked twice. Butter yellow, because I approve.",
  chore: "A chore. Pink, like the tablets I take after chores.",
  other: "I am not sure what that was. Orange.",
};

const KNOWN = { "api.github.com": "GitHub", "generativelanguage.googleapis.com": "Gemini" };

const sweater = () => house?.sweaters.find((s) => s.slug === slug) ?? blank;
const wool = () => {
  const choice = sweater().days.at(-1)?.choice;
  const ground = yarn(choice?.ground ?? "cranberry");
  return { ground, ink: yarn(choice?.ink ?? "mothball"), light: ["mothball", "eggnog", "butter", "antacid", "bluerinse", "gelatin", "handmedown", "lint"].includes(choice?.ground) };
};

const ahead = (s) => (s.slug && !s.chart.finished ? Array.from({ length: 7 - s.days.length }, (_, i) => dayName(addDays(s.castOn, s.days.length + i)).toUpperCase()) : []);

function fit() {
  const tall = window.innerHeight;
  let wide = 0;
  for (let k = 0; k < 3 && wide !== document.documentElement.clientWidth; k++) {
    wide = document.documentElement.clientWidth;
    p = plan(wide, tall);
    canvas.style.width = `${wide}px`;
    canvas.style.height = `${p.tall}px`;
  }
  const scale = Math.min(Math.max(2, window.devicePixelRatio || 1), Math.sqrt(5.6e6 / (wide * p.tall)));
  room = createRoom(p.cols, p.rows);
  base = furnish(p, room);
  quilt = new Quilt(p.cols, p.rows);
  fabric.resize({ wide: p.cols, tall: p.rows, px: Math.round(wide * scale), py: Math.round(p.tall * scale) });
  act.scale = scale;
  placeButtons();
  dirty = true;
}

let fineKey = "";
function paint() {
  const s = sweater();
  const look = { ...act, wool: wool() };
  const key = JSON.stringify([act.talk, act.hover, act.pressed, act.tied, act.tag, act.rows, act.lift, s.slug, p.cols, p.rows]);
  if (key !== fineKey) {
    fineKey = key;
    quilt.version++;
    quilt.fine.fill(0);
  }
  quilt.copy(base);
  hang(quilt, p, { chart: s.chart, rows: act.rows, part: act.part, lift: act.lift, lifeline: act.tied, tag: act.tag, ahead: ahead(s) });
  if (act.asleep) snore(quilt, p, act.zzz);
  seat(quilt, p, look);
  curl(quilt, p, look);
  wind(quilt, p, look);
  sewButtons(quilt, p, act.hover, act.pressed);
  if (act.talk) speak(quilt, p, { ...act.talk, hover: act.hover });
  quilt.finish();
}

function bulbs() {
  const t = clock.now / 1000;
  const out = new Float32Array(8);
  for (let i = 0; i < 5; i++) {
    const wave = calm ? 1 : act.party ? Math.max(0, 1 - ((((t - act.party) / 0.29 - i) % 5) + 5) % 5 / 1.6) : 0.5 + 0.5 * Math.sin(t * 1.9 - i * 1.2566);
    out[i] = act.asleep ? 0.55 + 0.45 * wave : 0.35 + 0.65 * wave;
  }
  out[5] = calm ? 0.3 : 0.14 + 0.36 * Math.abs(Math.sin(t * 3.1));
  out[6] = 0.46;
  return out;
}

function draw() {
  if (dirty) {
    paint();
    dirty = false;
  }
  const on = act.lamp;
  const light = bulbs();
  const levels = [...light].slice(0, 6).map((v, i) => v * (i < 5 ? 1.25 - 0.6 * on : 0.6));
  levels.push(on);
  const mix = (a, b) => a + (b - a) * on;
  const cam = act.camera ?? { x: 0, y: 0, zoom: 1 };
  const col = (canvas.width / p.cols) * (p.cols / (p.wide / p.col)) * cam.zoom;
  const lens = act.lens ? [(act.lens.x / p.col - cam.x) * col, ((act.lens.y * ASPECT) / p.col - cam.y) * (col / ASPECT), 25 * col * (p.tower ? 0.8 : 1), 3.6] : null;
  fabric.draw(quilt, { view: [cam.x, cam.y, col], room: room.mix([mix(0.47, 0.82), mix(0.44, 0.79), mix(0.64, 0.8)], levels), bulbs: light, lens });
}

let last = 0;
function move(to) {
  const from = clock.now;
  clock.now = to;
  const step = to - from;
  if (Math.abs(act.lamp - act.want) > 0.004) act.lamp += (act.want - act.lamp) * (1 - Math.exp(-step / 260));
  else act.lamp = act.want;
  if (calm) return;
  const flick = Math.floor(to / 110);
  if (flick !== last) {
    last = flick;
    if (act.talk && act.talk.shown < act.talk.letters) set({ mouth: ["open", "oh", "shut", "open", "shut", "oh", "open"][flick % 7] });
    else if (act.mouth !== "shut") set({ mouth: "shut" });
    if (!act.asleep) {
      const blink = flick % 37;
      if (act.eyes === "open" && blink === 0) set({ eyes: "shut", blinking: true });
      else if (act.blinking) set({ eyes: "open", blinking: false });
    }
    const cat = flick % 53;
    set({ wink: cat === 0 || cat === 1, tail: Math.round(Math.sin(to / 900) * 3 * (Math.sin(to / 5200) > -0.3 ? 1 : 0.2)) });
    if (act.asleep) set({ zzz: 1 + (Math.floor(flick / 7) % 3) });
    if (act.ringing) set({ beat: flick });
  }
}

async function advance(to) {
  for (;;) {
    clock.timers.sort((a, b) => a.at - b.at);
    const next = clock.timers[0];
    if (!next || next.at > to) break;
    clock.timers.shift();
    if (next.at > clock.now) move(next.at);
    next.done();
    await settle();
  }
  move(to);
}

let began = null;
let sleeping = false;
let lastDraw = 0;
async function loop(t) {
  requestAnimationFrame(loop);
  began ??= t - clock.now;
  if (sleeping || t - lastDraw < 30) return;
  lastDraw = t;
  sleeping = true;
  const to = Math.min(t - began, clock.now + 250);
  began = t - to;
  await advance(to);
  if (!calm || dirty || act.lamp !== act.want) draw();
  sleeping = false;
}

const tempo = { slow: 1, drop: () => 170 };
const lettersIn = (lines) => lines.reduce((n, l) => n + l.length, 0);
const typing = () => act.talk?.secret !== undefined || act.talk?.entry !== undefined;

async function say(head, text, { actions, hold = 0, secret, entry, tray, mine = turn, slow = tempo.slow } = {}) {
  const talk = { head, text, actions, secret, entry, tray };
  const m = measure(p, talk);
  $("said").textContent = `${head ? `${head}${/[?!.]$/.test(head) ? "" : "."} ` : ""}${text}`;
  talk.shown = lettersIn(m.head);
  talk.letters = talk.shown + lettersIn(m.lines);
  if (act.asleep) wakeUp();
  set({ talk });
  placeActions();
  quietSince = clock.now;
  if (calm) talk.shown = Infinity;
  while (talk.shown < talk.letters) {
    await beat(33 * slow);
    if (act.talk !== talk || mine !== turn) return false;
    talk.shown += 1;
    paintLater();
  }
  talk.shown = Infinity;
  paintLater();
  placeActions();
  if (hold) await beat(hold);
  quietSince = clock.now;
  return mine === turn;
}

const wakeUp = () => set({ asleep: false, eyes: "open", want: 1 });
const nodOff = () => {
  set({ asleep: true, eyes: "shut", mouth: "shut", want: 0.12, talk: null, ringing: false, brow: 0 });
  placeActions();
};

function interrupt() {
  turn++;
  set({ part: null, ringing: false, free: null, lift: 0, busy: false, brow: 0, eyes: "open", party: 0 });
  const s = sweater();
  set({ rows: s.chart.rows.length, ...lifelineOf(s) });
  return turn;
}

const lifelineOf = (s) => {
  const top = s.chart.bands.at(-1);
  const day = s.days.at(-1);
  return s.chart.finished || !top ? { tied: null, tag: "" } : { tied: top.from, tag: day.lifeline ?? "" };
};

async function knitRows(from, to, mine, rate = to - from > 24 ? 190 : 240) {
  const steps = rate < 100 ? 2 : 6;
  for (let r = from; r < to; r++) {
    for (let k = 1; k <= steps; k++) {
      set({ rows: r, part: { cols: Math.round((WIDE * k) / steps) - (k === steps ? 1 : 0), left: r % 2 === 0, beat: r * 6 + k }, needle: r * 3 + (k >> 1) });
      set({ free: workingYarn(p, act.rows, act.part), eyes: act.blinking ? act.eyes : "down" });
      if (k % 2) band.play("clack", { n: r * 3 + k });
      await beat(rate / steps);
      if (mine !== turn) return false;
    }
  }
  set({ rows: to, part: null, free: null, eyes: "open" });
  return true;
}

async function unravel(from, to, mine) {
  const right = p.sweater.x + WIDE;
  for (let r = from; r > to; r--) {
    const y = p.sweater.hem - r;
    set({ rows: r - 1, brow: 2, eyes: "open", free: crimped([r % 2 ? right - 1 : p.sweater.x + 4, y], [p.cat.x + 3, p.cat.y + 58], r * 1.7, 2.6) });
    band.play("rip", { n: r });
    await beat(62);
    if (mine !== turn) return false;
  }
  set({ free: null, rows: to });
  return true;
}

function lineFor(event) {
  switch (event.kind) {
    case "read": {
      const eve = event.eve ? ` And ${spell(event.eve)} from last night, after I put the needles down.` : "";
      if (!event.count) return `I rang GitHub on the connector. Not one commit today. Not one.${eve}`;
      return `I rang GitHub on the connector. ${capital(spell(event.count))} ${event.count === 1 ? "commit" : "commits"} today${event.count > 1 ? `, the first at ${oclock(event.first)} and the last at ${oclock(event.last)}` : `, at ${oclock(event.first)}`}.${eve}`;
    }
    case "lifeline":
      return event.id ? `First a lifeline through the stitches. That is checkpoint ${event.id}. If I ruin this, we all go back to here.` : null;
    case "look":
      return `${event.subject ? `${quoted(event.subject)} Let me hold that one` : `Let me hold ${event.id}`} up to the light. ${plural(event.added, "line")} in, ${event.removed} out.`;
    case "tangle":
      return "No, no. Nobody could knit that. Again.";
    case "silence":
      return "Now where did I put my words. Hold on, dear, it is a busy night on the line.";
    case "trouble":
      return "GitHub is not picking up. I try again tomorrow night, and I knit both days.";
    case "dozed":
      return "I dozed off for a minute there. My hands kept going.";
    case "note":
      return `It was late, so I left a note on your repository. "${event.title}"`;
    case "ask":
      return event.action === "rip_back" ? `May I pull out ${dayName(event.date)}? You have to say yes first.` : `I wrote you a note, "${event.title}". It only goes up when you say yes.`;
    default:
      return null;
  }
}

async function tell(event, title, mine) {
  if (event.kind === "pick") {
    set({ brow: 1 });
    const on = await say(title, event.remark, { hold: 900, mine });
    if (on) set({ brow: 0 });
    return on;
  }
  if (event.kind === "look") set({ eyes: "down" });
  const line = lineFor(event);
  return line ? say(title, line, { hold: 700, mine }) : mine === turn;
}

const farewell = (top) => `${plural(top.rows, "row")}, ${(top.rows * WIDE).toLocaleString("en-US")} stitches. Now the computer goes back to sleep, and so should you.`;

const noteOf = (note, label = "READ THE NOTE") => (note?.url ? [{ id: `open:${note.url}`, label, ground: "cranberry" }] : []);

async function replay(index = sweater().days.length - 1) {
  const s = sweater();
  const day = s.days[index];
  if (!day) return say("Patience", "I have not knitted a single day yet. I start tonight, at a quarter to midnight.");
  const mine = interrupt();
  const top = s.chart.bands[index];
  const before = index ? { tied: s.chart.bands[index - 1].from, tag: s.days[index - 1].lifeline ?? "" } : { tied: null, tag: "" };
  set({ busy: true, rows: top.from, ...before, talk: null, asleep: true, eyes: "shut", want: 0.05, minute: 1425 });
  placeActions();
  lookUp();
  const title = `${dayWords(day.date)}, 11:45 pm`;
  await beat(900);
  if (mine !== turn) return;
  set({ ringing: true });
  band.play("alarm");
  await beat(1100);
  if (mine !== turn) return;
  set({ ringing: false });
  wakeUp();
  if (!(await say(title, "There goes my alarm. It wakes the whole computer up, not just me.", { hold: 900, mine }))) return;
  let looks = 0;
  for (const event of day.log ?? []) {
    if (event.kind === "silence" || (event.kind === "look" && looks++)) continue;
    if (event.kind === "lifeline") set({ tied: top.from, tag: event.id ?? "" });
    if (!(event.kind === "knit" ? await knitRows(top.from, top.from + top.rows, mine) : await tell(event, title, mine))) return;
  }
  set({ rows: s.chart.rows.length });
  if (s.chart.finished) band.play("tada");
  await say(title, farewell(top), { mine, hold: 400, actions: noteOf(day.note) });
  if (mine === turn) set({ busy: false, minute: minuteIn(house.zone) });
}

async function sitWith() {
  const mine = interrupt();
  wakeUp();
  set({ busy: true });
  let heardSoFar = 0;
  let quiet = 0;
  let title = "Shh, I am counting";
  for (;;) {
    const night = await api("api/night").catch(() => null);
    if (mine !== turn) return;
    for (const event of night?.events.slice(heardSoFar) ?? []) {
      heardSoFar++;
      if (event.kind === "read") title = `${dayWords(event.date)}, live`;
      if (event.kind === "silence" && quiet++) continue;
      if (event.kind !== "knit") {
        if (event.kind === "lifeline") set({ tied: act.rows, tag: event.id ?? "" });
        if (!(await tell(event, title, mine))) return;
        continue;
      }
      await refresh(3);
      if (event.slug !== slug) choose(event.slug);
      const top = sweater().chart.bands.find((b) => b.from === event.from);
      if (!top) continue;
      set({ rows: top.from, tied: top.from });
      if (!(await knitRows(top.from, top.from + top.rows, mine))) return;
      set({ rows: sweater().chart.rows.length });
      if (event.finished) band.play("tada");
      if (!(await say(title, farewell(top), { mine, hold: 900, actions: noteOf(sweater().days.at(-1).note) }))) return;
    }
    if (night && !night.busy) break;
    set({ needle: act.needle + 1 });
    await beat(1500);
    if (mine !== turn) return;
  }
  await refresh(3);
  set({ busy: false });
}

function storyOf(r, c) {
  const s = sweater();
  const bell = bellAt(s.chart, r, c);
  if (bell) [r, c] = [bell.row, bell.col];
  if (r < HEM) return { head: `Cast on, ${WIDE} stitches`, text: s.gift ? "That is the hem. A week of somebody else's work starts here." : "That is the hem. Every week starts with a hem, two by two, tight enough to stay up." };
  const at = s.chart.bands.findIndex((b) => r >= b.from && r < b.from + b.rows);
  if (at < 0) return { head: "Bound off", text: "The week was over, so I closed the neck and put the sleeves on. Print the pattern and make one yourself." };
  const b = s.chart.bands[at];
  const day = s.days[at];
  const mark = b.marks.filter((m) => r >= m.row - 1 && r <= m.row + m.rows && c >= m.col - 1 && c <= m.col + m.cols).sort((x, y) => Math.abs(x.col + x.cols / 2 - c) + Math.abs(x.row + x.rows / 2 - r) - Math.abs(y.col + y.cols / 2 - c) - Math.abs(y.row + y.rows / 2 - r))[0];
  if (!mark) {
    const commit = day.commits.find((x) => x.id === day.about);
    return { head: dayWords(day.date), text: `${commit ? `${quoted(commit.subject)} ` : ""}${day.remark}`, commit, note: day.note };
  }
  const commit = day.commits[mark.commit];
  const late = commit.minute < 300;
  const quip = late ? "That one has a bell on it. You know why." : commit.eve ? "That one came in after I put the needles down." : QUIPS[commit.kind];
  return { head: `${dayWords(commit.eve ? addDays(day.date, -1) : day.date)}, ${oclock(commit.minute)}`, text: `${quoted(commit.subject)} ${quip}`, commit, note: late && day.note };
}

async function tellStitch(r, c) {
  interrupt();
  band.play("press");
  if ((r === act.tied || r === act.tied - 1) && !sweater().chart.finished) {
    return say("My lifeline", `That green thread is checkpoint ${act.tag || "zero"}. One tug and the whole computer goes back to how it was that night.`);
  }
  const { head, text, commit, note } = storyOf(r, c);
  const pinned = noteOf(note, commit && "THE NOTE");
  const link = commit ? [{ id: `open:https://github.com/${sweater().repo}/commit/${commit.id}`, label: pinned.length ? "THE COMMIT" : "SEE IT ON GITHUB", ground: "midnight" }] : [];
  await say(head, text, { actions: [...link, ...pinned] });
}

async function tipOut(tray, mine) {
  for (let k = 0; k < THINGS.length; k++) {
    for (const [i, lift] of (calm ? [0] : [16, 10, 3, 0, 2, 0]).entries()) {
      if (mine !== turn || act.talk?.tray !== tray) return;
      Object.assign(tray, { out: k + 1, lift });
      paintLater();
      if (lift === 0 && i < 4) band.play("drop", { n: k });
      await beat(33);
    }
    await beat(tempo.drop(k));
  }
}

const doing = {
  async wake() {
    const mine = interrupt();
    if (house.portrait) return say("I am a picture, dear", "You can ring a picture all day long. The real me gets up at a quarter to midnight. Press any stitch, I still know all the stories.", { mine, actions: LAST_NIGHT });
    band.play("alarm");
    set({ ringing: true, busy: true });
    wakeUp();
    const seen = api("api/peek", {}).catch(() => null);
    if (!(await say("I am up, I am up", "Let me ring GitHub and see what you did today.", { mine, hold: 200 }))) return;
    set({ ringing: false });
    const today = await seen;
    if (mine !== turn) return;
    if (!today || today.problem) return say("No dial tone", "The line is busy. Give it a minute, dear.", { mine });
    const bed = oclock(1425);
    const text = today.count ? `${capital(plural(today.count, "commit"))} so far, the last one at ${oclock(today.last.minute)}: "${today.last.subject}". I knit it in at ${bed}.` : `Nothing yet, and it is ${oclock(today.minute)}. I knit at ${bed} either way.`;
    if (!(await say(`${dayWords(today.date)}, so far`, text, { mine, actions: LAST_NIGHT }))) return;
    set({ busy: false });
  },
  replay: () => {
    if (sweater().guest) choose(house.sweaters[0].slug);
    return replay();
  },
  async rip() {
    interrupt();
    const day = sweater().days.at(-1);
    if (!day) return say("Nothing to rip", "The needles only hold the hem. Come back tomorrow.");
    const really = house.portrait ? "" : " To really do it I need the magic word.";
    const actions = [{ id: "show", label: "JUST SHOW ME", ground: "spruce" }, { id: "word", label: "I KNOW IT", ground: "cranberry" }];
    await say("Rip it back?", `Knitters call it frogging. Rip it, rip it. I can show you with ${dayName(day.date)}.${really}`, { actions: really ? actions : actions.slice(0, 1) });
  },
  async show() {
    const mine = interrupt();
    const s = sweater();
    const top = s.chart.bands.at(-1);
    set({ busy: true, talk: null });
    placeActions();
    lookUp();
    if (s.chart.finished) set({ rows: top.from + top.rows });
    if (!(await unravel(top.from + top.rows, top.from, mine))) return;
    if (!(await say("Gone", "And back to the lifeline. For you I only pretend. Watch, there it is again.", { mine, hold: 700 }))) return;
    if (!(await knitRows(top.from, top.from + top.rows, mine))) return;
    set({ rows: s.chart.rows.length, busy: false });
  },
  async word() {
    interrupt();
    askWord((word) => pullOut(api("api/rip", { slug, word })));
  },
  async print() {
    interrupt();
    band.play("press");
    const s = sweater();
    if (!s.days.length) return say("Nothing to print", "The needles only hold the hem. Come back tomorrow.");
    if (s.guest) printer.then(({ leaflet }) => keep(new Blob([leaflet(s.chart, s.days, s)], { type: "application/pdf" }), "pdf"));
    else if (!film) window.open(`pattern/${slug}.pdf`, "_blank", "noopener");
    await say("Here, take the pattern", `Every row, every stitch, and how much wool to buy. ${s.chart.finished ? "It fits a grown-up, and it itches." : "It ends where I ended, so come back when the week is over."}`);
  },
  async purse() {
    const mine = interrupt();
    set({ busy: true });
    const seen = api("api/purse").catch(() => null);
    if (!(await say("My purse?", "Go on then. I turn it out on the table.", { mine, hold: 300 }))) return;
    const bag = await seen;
    if (mine !== turn) return;
    set({ busy: false });
    if (!bag || bag.problem) return say("My purse", "The clasp is stuck. Try again in a minute.", { mine });
    const clean = bag.found.length ? `${plural(bag.found.length, "thing")} in here that should not be: ${bag.found.join(", ")}.` : `${plural(bag.files, "file")}, ${plural(bag.variables, "pocket")}, not one key and not one password.`;
    doing.bag = bag;
    const tray = { out: 0, lift: 0, found: bag.found.length > 0 };
    const told = say(house.portrait ? `Turned out ${dayWords(house.portrait)}` : "Turned out just now", `${clean} The connector holds the key. I just get the phone.`, { mine, tray, actions: [{ id: "phones", label: "WHO CAN YOU RING?", ground: "midnight" }] });
    await tipOut(tray, mine);
    await told;
  },
  async phones() {
    interrupt();
    const bag = doing.bag;
    const lines = bag.phones.map((c) => `${KNOWN[c.host] ?? c.host}, ${plural(c.paths.length, "path")}. `).join("");
    await say("Two numbers, no more", `${lines}Anything else is a wrong number. I asked GitHub who you are and it said ${bag.refused}. The street door is ${bag.outside === "shut" ? "locked" : "open, somebody should look at that"}.`, { tray: { things: [4] } });
  },
  async tune() {
    if (act.party) {
      interrupt();
      band.stop();
      return say("", "Thank you. My ears.");
    }
    const mine = interrupt();
    band.enable();
    band.play("tune");
    wakeUp();
    set({ party: clock.now / 1000 });
    say("Everybody now", "I only know the one song, but I know it all the way through.", { mine });
    await beat(TUNE_LONG * 1000);
    if (mine === turn) set({ party: 0 });
  },
  async swap() {
    if (!house || house.sweaters.length < 2) return;
    const mine = interrupt();
    band.play("press");
    set({ talk: null, busy: true });
    placeActions();
    const next = house.sweaters[(house.sweaters.findIndex((s) => s.slug === slug) + 1) % house.sweaters.length];
    if (!(await change(next, mine))) return;
    set({ busy: false });
    const dates = next.days.length ? `${dayName(next.days[0].date)} to ${dayName(next.days.at(-1).date)}` : "";
    if (next.guest) return say("And this one is yours", `That is ${next.repo}, ${dates}. I kept it warm for you.`, { mine, actions: TAKE_HOME });
    if (next.gift) return say("A present for you lot", `This is the real week of ${next.repo}, ${dates}. I read every commit and knitted it. It itches.`, { mine, actions: KNIT_MINE });
    if (!next.days.length) return say("Fresh on the needles", "Only the hem so far. A new week, a new sweater. I start on it at a quarter to midnight.", { mine });
    if (next.chart.finished) return say("My own dear one", `${dates}, all seven days and off the needles. Print the pattern and make one yourself.`, { mine, actions: TAKE_HOME });
    return say("My own dear one", "This one is my memory. I write nothing else down, so be careful with it.", { mine });
  },
  async mine() {
    interrupt();
    askRepo();
  },
  async knit() {
    hear($("entry").value);
  },
  async photo() {
    const { talk } = act;
    set({ talk: null });
    draw();
    canvas.toBlob((blob) => keep(blob, "jpg"), "image/jpeg", 0.93);
    set({ talk });
  },
  async ask() {
    interrupt();
    const item = house.waiting[0];
    if (!item) return say("Never mind", "It slipped my mind. It will come back to me.");
    const what = item.action === "leave_note" ? `I want to pin this on your repository. "${item.details.title}" ${item.details.body.replace(/\n+/g, " ")}` : `I would like to pull out ${dayName(item.details.date)}. ${item.why}`;
    await say("May I?", what, { actions: [{ id: "yes", label: "YES, NANA", ground: "spruce" }, { id: "no", label: "NO", ground: "cranberry" }] });
  },
  async yes() {
    const item = house.waiting[0];
    if (item) askWord((word) => answer(item, true, word));
  },
  async no() {
    const item = house.waiting[0];
    if (item) askWord((word) => answer(item, false, word));
  },
};

function choose(next) {
  slug = next;
  const s = sweater();
  set({ rows: s.chart.rows.length, part: null, free: null, ...lifelineOf(s) });
  dirty = true;
  $("days").replaceChildren(...s.days.map((day, i) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.textContent = `${dayWords(day.date)}, ${plural(day.commits.length, "commit")}: ${day.choice.word}`;
    button.onclick = () => tellStitch(s.chart.bands[i].from + 9, 2);
    li.append(button);
    return li;
  }));
}

const LAST_NIGHT = [{ id: "replay", label: "SHOW ME LAST NIGHT", ground: "spruce" }];
const KNIT_MINE = [{ id: "mine", label: "KNIT MY WEEK", ground: "spruce" }];
const ASK_ME = [{ id: "ask", label: "ASK ME", ground: "cranberry" }];
const TAKE_HOME = [{ id: "print", label: "PATTERN", ground: "spruce" }, { id: "photo", label: "PICTURE", ground: "cranberry" }];

let onEntry = null;
function askFor(head, text, more, then) {
  onEntry = then;
  say(head, text, more);
  const input = $("entry");
  input.type = more.secret === undefined ? "text" : "password";
  input.setAttribute("aria-label", head);
  input.value = "";
  input.hidden = false;
  placeActions();
  input.focus();
}

const askWord = (then) => askFor("The magic word", "Only my grandchild knows it. Type it and press Enter.", { secret: 0 }, then);
const askRepo = (head = "Whose week?", text = "Give me a public repository, the way it is written on the door. Like superfly/flyctl.") => askFor(head, text, { entry: "", actions: [{ id: "knit", label: "KNIT IT", ground: "spruce" }] }, knitYours);

function hear(text) {
  const then = onEntry;
  if (!then) return;
  onEntry = null;
  $("entry").value = "";
  $("entry").hidden = true;
  then(text);
}

function keep(blob, kind) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `nana-purl-${sweater().title}.${kind}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

const lookUp = () => p.tower && scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });

async function change(next, mine) {
  lookUp();
  for (let k = 1; k <= 15; k++) {
    if (k === 8) choose(next.slug);
    set({ lift: Math.round(230 * ((k < 8 ? k : 15 - k) / 7) ** 2) });
    await beat(38);
    if (mine !== turn) return false;
  }
  return true;
}

const doorbell = {
  call: (method, path) => errand(fetch(`https://api.github.com${path}`).then(async (res) => ({ status: res.status, body: await res.json() }))),
};
let printer = null;

async function knitYours(typed) {
  const repo = typed.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "").match(/^[\w.-]+\/[\w.-]+/)?.[0].replace(/\.git$/, "");
  if (!repo) return askRepo("Come again?");
  const mine = interrupt();
  set({ busy: true });
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const from = addDays(localTime(Date.now(), tz).date, -6);
  const reading = readDays(doorbell, { repo, from, count: 7, tz }).catch((error) => error);
  printer ??= import("./engine/leaflet.js");
  if (!(await say("One moment", `Let me ring GitHub about ${repo}.`, { mine, hold: 500 }))) return;
  const week = await reading;
  if (mine !== turn) return;
  if (week instanceof Error) {
    set({ busy: false });
    if (/404/.test(week.message)) return askRepo("Nobody by that name", "Is it private? I can only ring the public ones. Try another.");
    return say("Engaged", /403|429/.test(week.message) ? "GitHub says you rang too often this hour. Have some soup and try again later." : "GitHub did not pick up. Try again in a minute.", { mine });
  }
  const days = [];
  for (const { date, commits } of week) {
    const made = inHerSleep({ commits, bands: days.map((d) => d.choice) });
    days.push({ date, commits, ...made, note: null, lifeline: null, log: [] });
  }
  const guest = { slug: "yours", title: repo.split("/")[1], repo, castOn: from, gift: true, guest: true, days, chart: knit(days) };
  house.sweaters = [...house.sweaters.filter((s) => !s.guest), guest];
  if (!film) history.replaceState(null, "", `?knit=${repo}`);
  set({ talk: null });
  placeActions();
  if (!(await change(guest, mine))) return;
  if (!(await knitRows(HEM, guest.chart.bands.at(-1).from + guest.chart.bands.at(-1).rows, mine, 46))) return;
  set({ rows: guest.chart.rows.length, busy: false, brow: 1 });
  band.play("tada");
  const all = days.flatMap((d) => d.commits);
  const late = all.filter((c) => c.minute < 300).length;
  await say(all.length ? "There, all yours" : "Well, it is quiet", all.length ? `${plural(all.length, "commit")} in seven days${late ? `, ${late < 13 ? spell(late) : late} with a bell on for the hour` : ""}. For strangers I knit in my sleep, so these are my usual words. It itches all the same.` : `Seven days of ${repo} and not one commit. I knitted it anyway.`, { mine, actions: TAKE_HOME });
  set({ brow: 0 });
}

const dead = () => ({ ok: false, problem: "The line went dead." });

async function pullOut(asked) {
  const mine = turn;
  const top = sweater().chart.bands.at(-1);
  const done = await asked.catch(dead);
  if (mine !== turn) return;
  if (!done.ok) return say("No", capital(done.problem), { mine });
  set({ busy: true });
  await unravel(top.from + top.rows, top.from, mine);
  const back = done.item?.result?.lifeline;
  say(back ? `Back to ${back}` : "Pulled out", back ? "The green thread is a checkpoint. One tug, and the whole computer is back in that night. Hold on a second." : "By hand, stitch by stitch. I knit that day again tonight.", { mine });
  await pause(2500);
  await refresh(12);
  set({ busy: false });
}

async function answer(item, yes, word) {
  const mine = turn;
  const asked = api("api/answer", { id: item.id, yes, word });
  const rip = item.action === "rip_back";
  if (yes && rip) {
    choose(item.details.slug);
    return pullOut(asked);
  }
  const done = await asked.catch(dead);
  if (mine !== turn) return;
  if (!done.ok) return say("No", capital(done.problem), { mine });
  await refresh(3);
  if (!yes) return say("Fine", rip ? "Then it stays in. I only asked." : "Then I never wrote it.", { mine });
  await say("Done", "It is up, in my own words.", { mine, actions: noteOf(done.item.result) });
}

async function refresh(tries = 1) {
  for (let i = 0; i < tries; i++) {
    try {
      take(await api("api/sweaters"));
      return true;
    } catch {
      await pause(1500);
    }
  }
  return false;
}

function take(next) {
  const guest = house?.sweaters.find((s) => s.guest);
  house = next;
  for (const s of house.sweaters) s.chart = knit(s.days);
  if (guest) house.sweaters.push(guest);
  choose(house.sweaters.some((s) => s.slug === slug) ? slug : (query.get("sweater") ?? house.show ?? house.sweaters[0].slug));
  set({ minute: minuteIn(house.zone) });
}

function placeButtons() {
  const holder = $("buttons");
  const px = (n) => `${(n * p.col).toFixed(1)}px`;
  const py = (n) => `${((n * p.col) / ASPECT).toFixed(1)}px`;
  if (!holder.children.length)
    for (const b of BUTTONS) {
      const el = document.createElement("button");
      el.id = b.id;
      el.textContent = b.lines.join(" ");
      el.onclick = () => press(b.id);
      el.onpointerenter = el.onfocus = () => set({ hover: b.id });
      el.onpointerleave = el.onblur = () => set({ hover: null });
      holder.append(el);
    }
  p.buttons.forEach((b, i) => Object.assign(holder.children[i].style, { left: px(b.x), top: py(b.y), width: px(b.wide), height: py(b.tall) }));
}

function placeActions() {
  const holder = $("actions");
  holder.replaceChildren();
  const input = $("entry");
  if (!typing()) input.hidden = true;
  if (!act.talk) return;
  const m = speak(new Quilt(p.cols, p.rows), p, act.talk);
  for (const spot of m.spots) {
    const el = spot.id === "entry" ? input : document.createElement("button");
    Object.assign(el.style, { left: `${spot.x * p.col}px`, top: `${(spot.y * p.col) / ASPECT}px`, width: `${spot.wide * p.col}px`, height: `${(spot.tall * p.col) / ASPECT}px` });
    if (el === input) continue;
    el.textContent = spot.label;
    el.onclick = () => press(spot.id);
    el.onpointerenter = el.onfocus = () => set({ hover: spot.id });
    el.onpointerleave = el.onblur = () => set({ hover: null });
    holder.append(el);
  }
}

async function press(id) {
  band.play("press");
  set({ pressed: id, lens: null });
  beat(140).then(() => set({ pressed: null }));
  if (id.startsWith("open:")) return void window.open(id.slice(5), "_blank", "noopener");
  if (!house) return;
  await doing[id]();
}

const spotAt = (event) => {
  const box = canvas.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  return { x, y, col: x / p.col, row: (y * ASPECT) / p.col };
};
const stitchAt = ({ col, row }) => {
  const c = Math.floor(col) - p.sweater.x;
  const r = p.sweater.hem - 1 - Math.floor(row);
  return c >= 0 && c < WIDE && r >= 0 && r < act.rows && !act.lift ? [r, c] : null;
};
const inside = ({ col, row }, x, y, wide, tall) => col >= x && col < x + wide && row >= y && row < y + tall;

canvas.addEventListener("pointermove", (event) => {
  const at = spotAt(event);
  const on = stitchAt(at) && !act.busy && event.pointerType !== "touch";
  act.lens = on ? { x: at.x, y: at.y } : null;
  canvas.style.cursor = on ? "none" : inside(at, p.cat.x, p.cat.y, 48, 76) || inside(at, p.nana.x + 20, p.nana.y, 62, 178) ? "pointer" : "default";
});
canvas.addEventListener("pointerleave", () => (act.lens = null));
canvas.addEventListener("click", (event) => {
  if (!house) return;
  const at = spotAt(event);
  const stitch = stitchAt(at);
  if (stitch && !act.busy) {
    if (event.pointerType === "touch") {
      act.lens = { x: at.x, y: at.y };
      const mine = turn + 1;
      beat(2600).then(() => mine === turn && (act.lens = null));
    }
    return void tellStitch(...stitch);
  }
  if (inside(at, p.cat.x, p.cat.y, 48, 76)) {
    interrupt();
    band.play("purr");
    return void say("Don't mind him", "That is Segfault. He sits on the wool and he judges. The hat was my idea.");
  }
  if (inside(at, p.nana.x + 18, p.nana.y, 66, 178)) return void hello(true);
  if (act.asleep) return void hello(true);
  if (act.busy) {
    interrupt();
    set({ talk: null });
    placeActions();
  }
});

$("entry").addEventListener("input", (event) => {
  if (!typing()) return;
  if (act.talk.entry === undefined) act.talk.secret = event.target.value.length;
  else act.talk.entry = event.target.value;
  paintLater();
});
$("entry").addEventListener("keydown", (event) => event.key === "Enter" && hear(event.target.value));

async function hello(again = false) {
  if (house.busy) return sitWith();
  const mine = interrupt();
  wakeUp();
  const slept = house.naps?.last ?? 0;
  if (!again) {
    const first = house.portrait ? ["This is my portrait", `The real me lives on a Fly.io Sprite. This is the room as it was on ${dayWords(house.portrait)}. The cat has not moved.`] : slept > 60_000 ? ["You woke me up", `I was asleep for ${howLong(slept)}, and so was the whole computer. It costs next to nothing that way.`] : ["Come in, come in", "Sit down. I read what you commit all day, and at night I knit it into a sweater. You will wear it."];
    if (!(await say(...first, { mine, hold: 2600 }))) return;
  }
  const n = sweater().days.length;
  const asks = house.waiting.length > 0 && !sweater().guest;
  await say(sweater().gift ? "A present" : `${capital(plural(n, "day"))} on the needles`, `Every band is a day, and every dot on the blue strip is a commit. Press any stitch and I will tell you what happened.${asks ? " And I have a question for you." : ""}`, { mine, actions: sweater().guest ? TAKE_HOME : asks ? [...KNIT_MINE, ...ASK_ME] : KNIT_MINE });
}

let sawBedtime = false;
const bedtime = () => house.bedtime.split(":").reduce((h, m) => Number(h) * 60 + Number(m));

async function begin() {
  fit();
  addEventListener("resize", () => {
    fit();
    placeActions();
  });
  if (!film) requestAnimationFrame(loop);
  await refresh(6);
  if (!house) return say("Nobody home", "The computer did not wake up. Try the door again in a minute.");
  if (film) return;
  await beat(700);
  if (query.has("knit")) knitYours(query.get("knit"));
  else hello();
  for (;;) {
    await beat(5000);
    const late = minuteIn(house.zone);
    if (late === bedtime() + 1 && !sawBedtime) {
      sawBedtime = true;
      await refresh(2);
      if (house.busy) sitWith();
    }
    if (!act.asleep && !act.busy && !act.party && !typing() && clock.now - quietSince > 55_000) nodOff();
  }
}

await begin();

if (film) {
  Object.assign(window, {
    __ready: true,
    nana: { act, set, clock, advance, draw, press, hello, replay, knitYours, say, tell, lineFor, tellStitch, interrupt, choose, change, knitRows, hear, beat, nodOff, wakeUp, band, tempo, lettersIn: (talk) => lettersIn(measure(p, talk).lines), canvas, heard, record, get plan() { return p; }, get house() { return house; }, sweater, stitchAt, setTurn: () => ++turn },
  });
  draw();
}

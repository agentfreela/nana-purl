import { kindOf } from "../engine/yarn.js";
import { plain } from "../engine/letters.js";

const formatters = new Map();

function parts(at, tz) {
  if (!formatters.has(tz)) formatters.set(tz, new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
  return Object.fromEntries(formatters.get(tz).formatToParts(new Date(at)).map((p) => [p.type, p.value]));
}

export function localTime(at, tz) {
  const p = parts(at, tz);
  return { date: `${p.year}-${p.month}-${p.day}`, minute: Number(p.hour) * 60 + Number(p.minute) };
}

export function addDays(date, days) {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 864e5).toISOString().slice(0, 10);
}

export function startOfDay(date, tz) {
  const wanted = Date.parse(`${date}T00:00:00Z`);
  let guess = wanted;
  for (let i = 0; i < 3; i++) {
    const p = parts(guess, tz);
    const seen = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
    guess += wanted - seen;
  }
  return new Date(guess);
}

export function clock(minute) {
  const h = Math.floor(minute / 60);
  return `${h % 12 || 12}:${String(minute % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

export function tidy(raw, tz) {
  return raw
    .filter((c) => c?.sha && c.commit && (c.parents?.length ?? 1) < 2)
    .map((c) => {
      const at = c.commit.committer?.date || c.commit.author?.date;
      const subject = plain(String(c.commit.message || "").split("\n")[0]).trim().slice(0, 140) || "no message";
      return { id: c.sha.slice(0, 7), at, ...localTime(at, tz), subject, kind: kindOf(subject) };
    })
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

export async function readDay(line, { repo, date, tz }) {
  const since = startOfDay(date, tz).toISOString();
  const until = new Date(startOfDay(addDays(date, 1), tz).getTime() - 1000).toISOString();
  const raw = [];
  for (let page = 1; page <= 5; page++) {
    const res = await line.call("GET", `/repos/${repo}/commits?since=${since}&until=${until}&per_page=100&page=${page}`);
    if (res.status === 409) break;
    if (res.status !== 200) throw new Error(`GitHub said ${res.status}`);
    raw.push(...res.body);
    if (res.body.length < 100) break;
  }
  return tidy(raw, tz)
    .filter((c) => c.date === date)
    .map(({ date: _, ...c }) => c);
}

export async function lookAt(line, { repo, id }) {
  if (!/^[0-9a-f]{7,40}$/.test(id)) throw new Error("that is not a commit");
  const res = await line.call("GET", `/repos/${repo}/commits/${id}`);
  if (res.status !== 200) throw new Error(`GitHub said ${res.status}`);
  const files = res.body.files || [];
  return {
    id: id.slice(0, 7),
    message: plain(res.body.commit.message).slice(0, 600),
    added: res.body.stats?.additions ?? 0,
    removed: res.body.stats?.deletions ?? 0,
    files: files.slice(0, 8).map((f) => f.filename),
    more: Math.max(0, files.length - 8),
  };
}

export async function openIssue(line, { repo, title, body }) {
  const res = await line.call("POST", `/repos/${repo}/issues`, { title, body });
  if (res.status !== 201) throw new Error(`GitHub said ${res.status}`);
  return { url: res.body.html_url, number: res.body.number };
}

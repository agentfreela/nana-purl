import { kindOf } from "./yarn.js";
import { plain } from "./letters.js";
import { addDays, localTime, startOfDay } from "./when.js";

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

export async function readDays(line, { repo, from, count, tz }) {
  const since = startOfDay(from, tz).toISOString();
  const until = new Date(startOfDay(addDays(from, count), tz).getTime() - 1000).toISOString();
  const raw = [];
  for (let page = 1; page <= 5; page++) {
    const res = await line.call("GET", `/repos/${repo}/commits?since=${since}&until=${until}&per_page=100&page=${page}`);
    if (res.status === 409) break;
    if (res.status !== 200) throw new Error(`GitHub said ${res.status}`);
    raw.push(...res.body);
    if (res.body.length < 100) break;
  }
  const commits = tidy(raw, tz);
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(from, i);
    return { date, commits: commits.filter((c) => c.date === date).map(({ date: _, ...c }) => c) };
  });
}

export async function readDay(line, { repo, date, tz }) {
  const [day] = await readDays(line, { repo, from: date, count: 1, tz });
  return day.commits;
}

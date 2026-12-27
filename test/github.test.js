import test from "node:test";
import assert from "node:assert/strict";
import { lookAt, openIssue } from "../src/agent/github.js";
import { readDay, readDays, tidy } from "../src/engine/day.js";
import { addDays, clock, localTime, startOfDay } from "../src/engine/when.js";
import { kindOf } from "../src/engine/yarn.js";

const NY = "America/New_York";
const commit = (sha, date, message, parents = 1) => ({ sha: sha.padEnd(40, "0"), parents: Array(parents).fill({}), commit: { message, committer: { date }, author: { date: "2020-01-01T00:00:00Z" } } });
const lineOf = (...pages) => {
  const asked = [];
  return { asked, async call(method, path, body) { asked.push({ method, path, body }); return pages.shift() ?? { status: 200, body: [] }; } };
};

test("a day starts at midnight where the person lives, also when the clocks change", () => {
  assert.equal(startOfDay("2026-12-27", NY).toISOString(), "2026-12-27T05:00:00.000Z");
  assert.equal(startOfDay("2026-07-04", NY).toISOString(), "2026-07-04T04:00:00.000Z");
  assert.equal(startOfDay("2026-03-08", NY).toISOString(), "2026-03-08T05:00:00.000Z");
  assert.equal(startOfDay("2026-03-09", NY).toISOString(), "2026-03-09T04:00:00.000Z");
  assert.equal(startOfDay("2026-11-02", NY).toISOString(), "2026-11-02T05:00:00.000Z");
  assert.equal(startOfDay("2026-12-27", "Asia/Kolkata").toISOString(), "2026-12-26T18:30:00.000Z");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.deepEqual(localTime("2026-12-28T04:59:00Z", NY), { date: "2026-12-27", minute: 1439 });
  assert.deepEqual(localTime("2026-12-28T05:00:00Z", NY), { date: "2026-12-28", minute: 0 });
  assert.deepEqual([0, 220, 720, 1439].map(clock), ["12:00 am", "3:40 am", "12:00 pm", "11:59 pm"]);
});

test("commits come out sorted, short, without merges and at the hour they landed", () => {
  const day = tidy([commit("bbbbbbb", "2026-12-24T16:45:00Z", "Fix the door\n\nLong story"), commit("ccccccc", "2026-12-24T17:00:00Z", "Merge branch", 2), commit("aaaaaaa", "2026-12-24T08:40:00Z", "Add “naïve” mode — finally 🎄"), {}, null], NY);
  assert.deepEqual(day.map((c) => [c.id, c.minute, c.kind, c.subject]), [["aaaaaaa", 220, "feature", 'Add "naive" mode - finally'], ["bbbbbbb", 705, "fix", "Fix the door"]]);
});

test("the day is asked for with its own edges and read to the last page", async () => {
  const full = Array.from({ length: 100 }, (_, i) => commit(String(1000000 + i), "2026-12-27T15:00:00Z", `Commit ${i}`));
  const line = lineOf({ status: 200, body: full }, { status: 200, body: [commit("abcdef1", "2026-12-28T04:30:00Z", "Last one"), commit("abcdef2", "2026-12-28T05:30:00Z", "Tomorrow already")] });
  const day = await readDay(line, { repo: "a/b", date: "2026-12-27", tz: NY });
  assert.equal(day.length, 101);
  assert.equal(day.at(-1).id, "abcdef1");
  assert.equal("date" in day[0], false);
  assert.equal(line.asked[0].path, "/repos/a/b/commits?since=2026-12-27T05:00:00.000Z&until=2026-12-28T04:59:59.000Z&per_page=100&page=1");
  assert.equal(line.asked.length, 2);
});

test("a whole week is one question, and every commit lands on its own day", async () => {
  const line = lineOf({ status: 200, body: [commit("ccccccc", "2026-12-27T04:59:00Z", "Late on the last"), commit("bbbbbbb", "2026-12-26T05:00:00Z", "First thing on the last"), commit("aaaaaaa", "2026-12-20T15:00:00Z", "On the first")] });
  const week = await readDays(line, { repo: "a/b", from: "2026-12-20", count: 7, tz: NY });
  assert.deepEqual(week.map((d) => d.commits.length), [1, 0, 0, 0, 0, 0, 2]);
  assert.deepEqual(week.at(-1).commits.map((c) => c.minute), [0, 1439]);
  assert.equal(line.asked.length, 1);
  assert.match(line.asked[0].path, /since=2026-12-20T05:00:00.000Z&until=2026-12-27T04:59:59.000Z/);
});

test("an empty repository is a quiet day and a broken line is not", async () => {
  assert.deepEqual(await readDay(lineOf({ status: 409, body: { message: "Git Repository is empty." } }), { repo: "a/b", date: "2026-12-27", tz: NY }), []);
  await assert.rejects(readDay(lineOf({ status: 403, body: {} }), { repo: "a/b", date: "2026-12-27", tz: NY }), /403/);
});

test("she can look at a commit but only at a commit", async () => {
  const line = lineOf({ status: 200, body: { commit: { message: "Add\nmore" }, stats: { additions: 5, deletions: 2 }, files: Array.from({ length: 11 }, (_, i) => ({ filename: `f${i}` })) } });
  assert.deepEqual(await lookAt(line, { repo: "a/b", id: "abcdef1" }), { id: "abcdef1", message: "Add\nmore", added: 5, removed: 2, files: ["f0", "f1", "f2", "f3", "f4", "f5", "f6", "f7"], more: 3 });
  await assert.rejects(lookAt(line, { repo: "a/b", id: "../../user" }), /not a commit/);
});

test("a note is one issue in one repository", async () => {
  const line = lineOf({ status: 201, body: { html_url: "https://github.com/a/b/issues/1", number: 1, body: "x" } });
  assert.deepEqual(await openIssue(line, { repo: "a/b", title: "Go to bed", body: "Nana" }), { url: "https://github.com/a/b/issues/1", number: 1 });
  assert.deepEqual(line.asked, [{ method: "POST", path: "/repos/a/b/issues", body: { title: "Go to bed", body: "Nana" } }]);
});

test("kinds of work are told apart by how people really write", () => {
  const say = { "Fix the stitch count": "fix", "Avoid a nil certificate panic": "fix", "Retry SSH handshake EOF once": "fix", "feat(api): sleep": "feature", "Add two alphabets": "feature", "chore(deps): bump the aws-sdk group": "chore", "docs: explain the hem": "docs", "Test the neck": "test", "Inherit TRACEPARENT from supervising processes": "other", "": "other" };
  for (const [subject, kind] of Object.entries(say)) assert.equal(kindOf(subject), kind, subject);
});

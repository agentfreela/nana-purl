import test from "node:test";
import assert from "node:assert/strict";
import { Basket, createDoor, hashWord, judge, noteProblems } from "../src/agent/permission.js";

const home = "agentfreela/nana-purl";
const note = { title: "Go to bed", body: "It was 3:12 and you were fixing a sleeve. Nana" };
const late = { repo: home, home, commits: [{ minute: 192 }], notesTonight: 0 };

test("after a commit past midnight she may leave one note on her own", () => {
  assert.equal(judge("leave_note", note, late).verdict, "do");
  assert.match(judge("leave_note", note, late).why, /3:12 am/);
  assert.equal(judge("leave_note", note, { ...late, notesTonight: 1 }).verdict, "ask");
});

test("five in the morning is early, not late", () => {
  assert.equal(judge("leave_note", note, { ...late, commits: [{ minute: 299 }] }).verdict, "do");
  assert.equal(judge("leave_note", note, { ...late, commits: [{ minute: 300 }, { minute: 1439 }] }).verdict, "ask");
  assert.equal(judge("leave_note", note, { ...late, commits: [] }).verdict, "ask");
});

test("she never writes in somebody else's repository", () => {
  assert.equal(judge("leave_note", note, { ...late, repo: "superfly/flyctl" }).verdict, "never");
});

test("a note has no links, no names and no novels", () => {
  assert.deepEqual(noteProblems(note), []);
  for (const bad of [{ title: "", body: "x" }, { title: "x", body: " " }, { title: "x".repeat(81), body: "x" }, { title: "x", body: "x".repeat(601) }, { title: "x", body: "hi @someone" }, { title: "x", body: "see https://example.org" }, { title: "x", body: "[a](b)" }, undefined]) {
    assert.ok(noteProblems(bad).length, JSON.stringify(bad));
    assert.equal(judge("leave_note", bad, late).verdict, "never");
  }
});

test("everything else asks, and what she was never taught is a no", () => {
  assert.equal(judge("rip_back").verdict, "ask");
  for (const action of ["push_code", "delete_repo", "close_issue", "", undefined, "constructor", "leave_note "]) assert.equal(judge(action, note, late).verdict, "never");
});

function basket({ performed = [], now = () => 0, fail = false } = {}) {
  const saves = [];
  const b = new Basket({ now, door: (word) => word === "gingersnap", save: async (items) => saves.push(JSON.stringify(items)), perform: async (action, details) => { performed.push([action, details]); if (fail) throw new Error("the line went dead"); return { url: "x" }; } });
  return { b, performed, saves };
}

test("nothing happens until the right person says yes, and then it happens once", async () => {
  const { b, performed } = basket();
  const item = await b.put("rip_back", { date: "2026-12-27" }, "crooked");
  assert.deepEqual(performed, []);
  assert.equal((await b.answer(item.id, true, "please")).ok, false);
  assert.equal((await b.answer(item.id, true)).ok, false);
  assert.deepEqual(performed, []);
  assert.equal((await b.answer(item.id, true, "gingersnap")).ok, true);
  assert.equal((await b.answer(item.id, true, "gingersnap")).ok, false);
  assert.deepEqual(performed, [["rip_back", { date: "2026-12-27" }]]);
});

test("two hands on the same yes still pull once", async () => {
  const { b, performed } = basket();
  const item = await b.put("leave_note", note, "");
  await Promise.all([b.answer(item.id, true, "gingersnap"), b.answer(item.id, true, "gingersnap")]);
  assert.equal(performed.length, 1);
});

test("a no is a no, for good", async () => {
  const { b, performed } = basket();
  const item = await b.put("leave_note", note, "");
  assert.equal((await b.answer(item.id, false, "gingersnap")).ok, true);
  assert.equal((await b.answer(item.id, true, "gingersnap")).ok, false);
  assert.deepEqual(performed, []);
});

test("asking twice is one question and an old question goes away", async () => {
  let at = 0;
  const { b, performed } = basket({ now: () => at });
  const first = await b.put("leave_note", note, "");
  assert.equal((await b.put("leave_note", { ...note }, "")).id, first.id);
  assert.equal(b.waiting().length, 1);
  at = 48 * 3600e3 + 1;
  assert.equal(b.waiting().length, 0);
  assert.equal((await b.answer(first.id, true, "gingersnap")).ok, false);
  assert.deepEqual(performed, []);
});

test("a yes that fails says so and is written down", async () => {
  const { b, saves } = basket({ fail: true });
  const item = await b.put("leave_note", note, "");
  assert.deepEqual(await b.answer(item.id, true, "gingersnap").then((r) => [r.ok, r.problem]), [false, "the line went dead"]);
  assert.match(saves.at(-1), /"failed"/);
});

test("the door knows the word without keeping it and stops guessers", () => {
  let at = 0;
  const kept = hashWord("gingersnap");
  assert.ok(!JSON.stringify(kept).includes("gingersnap"));
  const door = createDoor(kept, { now: () => at });
  assert.equal(door("gingersnap"), true);
  for (let i = 0; i < 5; i++) assert.equal(door(`guess ${i}`), false);
  assert.equal(door("gingersnap"), false);
  at = 11 * 60e3;
  assert.equal(door("gingersnap"), true);
  assert.equal(createDoor(null)("anything"), false);
  assert.equal(door(undefined), false);
});

import { randomUUID, scryptSync, timingSafeEqual, randomBytes } from "node:crypto";
import { LATE_UNTIL } from "../engine/chart.js";
import { clock } from "../engine/when.js";

export const NOTE_TITLE = 80;
export const NOTE_BODY = 600;
const PATIENCE = 48 * 3600e3;

export function noteProblems({ title, body } = {}) {
  const problems = [];
  if (typeof title !== "string" || !title.trim()) problems.push("the note has no title");
  else if (title.length > NOTE_TITLE) problems.push(`the title is longer than ${NOTE_TITLE} characters`);
  if (typeof body !== "string" || !body.trim()) problems.push("the note is empty");
  else if (body.length > NOTE_BODY) problems.push(`the note is longer than ${NOTE_BODY} characters`);
  const text = `${title}\n${body}`;
  if (/@\w/.test(text)) problems.push("a note never calls anybody by @name");
  if (/https?:|www\.|\]\(/i.test(text)) problems.push("a note never carries links");
  return problems;
}

export function judge(action, details = {}, facts = {}) {
  if (action === "leave_note") {
    const problems = noteProblems(details);
    if (problems.length) return { verdict: "never", why: problems.join("; ") };
    if (facts.repo !== facts.home) return { verdict: "never", why: "that is somebody else's house" };
    const late = (facts.commits ?? []).filter((c) => c.minute < LATE_UNTIL);
    if (!late.length) return { verdict: "ask", why: "nobody was up past midnight, so the note waits for a yes" };
    if (facts.notesTonight) return { verdict: "ask", why: "one note a night is plenty" };
    return { verdict: "do", why: `there is a commit at ${clock(late[0].minute)}` };
  }
  if (action === "rip_back") return { verdict: "ask", why: "yarn only comes out with a yes" };
  return { verdict: "never", why: "nobody taught her that" };
}

export function hashWord(word, salt = randomBytes(16).toString("hex")) {
  return { salt, hash: scryptSync(String(word), salt, 32).toString("hex") };
}

export function createDoor(stored, { now = Date.now, tries = 5, rest = 10 * 60e3 } = {}) {
  let wrong = [];
  return (word) => {
    wrong = wrong.filter((at) => now() - at < rest);
    if (!stored?.hash || wrong.length >= tries) return false;
    const given = Buffer.from(hashWord(word ?? "", stored.salt).hash, "hex");
    const right = timingSafeEqual(given, Buffer.from(stored.hash, "hex"));
    if (!right) wrong.push(now());
    return right;
  };
}

export class Basket {
  constructor({ items = [], now = Date.now, door, perform, save = async () => {} }) {
    Object.assign(this, { items, now, door, perform, save });
  }

  waiting() {
    for (const item of this.items) if (item.state === "waiting" && this.now() - item.at > PATIENCE) item.state = "gone";
    return this.items.filter((item) => item.state === "waiting");
  }

  async put(action, details, why) {
    const same = this.waiting().find((item) => item.action === action && JSON.stringify(item.details) === JSON.stringify(details));
    if (same) return same;
    const item = { id: randomUUID(), action, details, why, at: this.now(), state: "waiting" };
    this.items.push(item);
    await this.save(this.items);
    return item;
  }

  async answer(id, yes, word) {
    const item = this.waiting().find((i) => i.id === id);
    if (!item) return { ok: false, problem: "she is not asking that any more" };
    if (!this.door(word)) return { ok: false, problem: "that is not the magic word" };
    item.state = yes ? "yes" : "no";
    item.answered = this.now();
    await this.save(this.items);
    if (!yes) return { ok: true, item };
    try {
      item.result = await this.perform(item.action, item.details);
      item.state = "done";
    } catch (error) {
      item.state = "failed";
      item.problem = error.message;
    }
    await this.save(this.items);
    return { ok: item.state === "done", item, problem: item.problem };
  }
}

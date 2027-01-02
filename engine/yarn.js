export const YARNS = [
  { id: "eggnog", name: "Eggnog", hex: "#F2E2BE", light: true },
  { id: "mothball", name: "Mothball", hex: "#FBF6EC", light: true },
  { id: "cranberry", name: "Canned Cranberry", hex: "#C91F31", light: false },
  { id: "oldflame", name: "Old Flame", hex: "#87152A", light: false },
  { id: "spruce", name: "Fake Spruce", hex: "#1E7F47", light: false },
  { id: "basement", name: "Church Basement", hex: "#0F4636", light: false },
  { id: "gelatin", name: "Lime Gelatin", hex: "#9CCB3B", light: true },
  { id: "dentist", name: "Dentist Teal", hex: "#14A39D", light: false },
  { id: "midnight", name: "Way Past Midnight", hex: "#1C2454", light: false },
  { id: "handmedown", name: "Hand-Me-Down Blue", hex: "#6DB5E8", light: true },
  { id: "antacid", name: "Antacid Pink", hex: "#F48FB1", light: true },
  { id: "lipstick", name: "Lipstick on a Mug", hex: "#D41E78", light: false },
  { id: "bingo", name: "Bingo Purple", hex: "#6C3AA3", light: false },
  { id: "bluerinse", name: "Blue Rinse", hex: "#BBA8E6", light: true },
  { id: "sofa", name: "Sofa Mustard", hex: "#DF9F1C", light: false },
  { id: "butter", name: "Butter Dish", hex: "#FAD54C", light: true },
  { id: "heater", name: "Space Heater", hex: "#F2622B", light: false },
  { id: "gravy", name: "Gravy", hex: "#7B4528", light: false },
  { id: "toast", name: "Burnt Toast", hex: "#3D2418", light: false },
  { id: "lint", name: "Dryer Lint", hex: "#A6A3A8", light: true },
];

const byId = new Map(YARNS.map((y, i) => [y.id, i]));

export function yarn(id) {
  const i = byId.get(id);
  if (i === undefined) throw new Error(`no such yarn: ${id}`);
  return i;
}

export function hasYarn(id) {
  return byId.has(id);
}

export const KINDS = {
  feature: { yarn: "gelatin", says: "something new" },
  fix: { yarn: "cranberry", says: "a mend" },
  docs: { yarn: "mothball", says: "a letter" },
  test: { yarn: "butter", says: "a double check" },
  chore: { yarn: "antacid", says: "a chore" },
  other: { yarn: "heater", says: "a bit of everything" },
};

const RULES = [
  ["chore", /^(chore|build|ci|deps|bump|release|merge|revert "?chore)\b|dependabot|\bbump\b/i],
  ["docs", /^(docs?|readme|changelog)\b|\b(readme|typo|comment|document|license)\b/i],
  ["test", /^tests?\b|\b(tests?|spec|coverage|fixture)\b/i],
  ["fix", /^(fix|bug|hotfix|revert|patch)\b|\b(fix(es|ed)?|bug|crash|panic|leak|wrong|broken|avoid|prevent|instead of|keep|reject|handle|retry|retries|recover|stop|respect|honor|close|restore)\b/i],
  ["feature", /^(feat|feature|add|new|create|build|let|allow|support|show|draw|knit|teach)\b|\b(adds?|new|support|accepts?|offer)\b/i],
];

export function kindOf(subject) {
  const text = String(subject || "").replace(/^\w+\([^)]*\)!?:/, (m) => m.replace(/\([^)]*\)/, ""));
  for (const [kind, rule] of RULES) if (rule.test(text)) return kind;
  return "other";
}

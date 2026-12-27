import { KINDS } from "../src/engine/yarn.js";
import { MOTIFS } from "../src/engine/motifs.js";

const kinds = Object.keys(KINDS);
const motifs = [...MOTIFS.keys()];
const wool = [["eggnog", "cranberry", "spruce"], ["basement", "butter", "heater"], ["antacid", "oldflame", "mothball"], ["bingo", "gelatin", "butter"], ["sofa", "toast", "mothball"], ["mothball", "dentist", "lipstick"], ["oldflame", "handmedown", "butter"]];
const words = ["MOVED IN", "UP AT 3:00", "OH. NO", "TESTS PASS", "RIP IT", "7 FIXES!", "GO TO BED"];

export function week(counts, seed = 7) {
  let n = seed;
  const roll = (max) => (n = (n * 1103515245 + 12345) % 2147483648) % max;
  return counts.map((count, i) => ({
    date: `2026-12-${20 + i}`,
    commits: Array.from({ length: count }, (_, k) => ({ minute: roll(1440), kind: kinds[roll(kinds.length)], subject: `Commit ${k} (with brackets) \\ and a slash`, id: "abc1234", at: "2026-12-20T12:00:00Z" })).sort((a, b) => a.minute - b.minute),
    choice: { word: words[i], motif: motifs[(i * 5) % motifs.length], ground: wool[i][0], ink: wool[i][1], spark: wool[i][2] },
    remark: "Very nice, dear.",
  }));
}

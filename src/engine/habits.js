import { checkChoice, LATE_UNTIL } from "./chart.js";
import { MOTIFS } from "./motifs.js";
import { clock } from "./when.js";

const HABITS = {
  late: ["GO TO BED", "owl", ["midnight", "butter", "antacid"]],
  quiet: ["NOT A PEEP", "sheep", ["bluerinse", "midnight", "butter"]],
  fix: ["MEND! MEND!", "mitten", ["butter", "cranberry", "spruce"]],
  feature: ["NEW! NEW!", "gift", ["spruce", "eggnog", "cranberry"]],
  docs: ["DEAR DIARY", "book", ["handmedown", "oldflame", "mothball"]],
  test: ["COUNT TWICE", "rose", ["mothball", "bingo", "heater"]],
  chore: ["CHORES", "broom", ["sofa", "toast", "mothball"]],
  other: ["ODDS & ENDS", "stocking", ["dentist", "mothball", "cranberry"]],
};

const SPARE_WORDS = ["AGAIN?", "MORE!", "STILL AT IT", "KEEP WARM", "EAT SOUP", "SIT UP", "WELL WELL"];
const SPARE_WOOL = [["heater", "midnight", "butter"], ["gelatin", "bingo", "mothball"], ["antacid", "oldflame", "spruce"], ["eggnog", "gravy", "cranberry"], ["basement", "butter", "lipstick"]];

export function inHerSleep({ commits, bands }) {
  const before = bands.map((b) => ({ word: b.word, motif: b.motif, ground: b.ground }));
  const late = commits.filter((c) => c.minute < LATE_UNTIL);
  const counts = commits.reduce((all, c) => ({ ...all, [c.kind]: (all[c.kind] ?? 0) + 1 }), {});
  const most = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
  const habit = HABITS[!commits.length ? "quiet" : late.length ? "late" : most];
  const words = [habit[0], ...SPARE_WORDS];
  const motifs = [habit[1], ...MOTIFS.keys()];
  const wools = [habit[2], ...SPARE_WOOL];
  for (const [ground, ink, spark] of wools)
    for (const word of words)
      for (const motif of motifs) {
        const checked = checkChoice({ word, motif, ground, ink, spark }, before);
        if (checked.ok) return { choice: checked.choice, remark: sleepRemark(commits, late, most, bands.length), by: "sleep" };
      }
  throw new Error("no yarn left");
}

const SAYINGS = {
  late: [(c) => `At ${c.late} you should have been in bed. I put a bell on that one.`, (c) => `The light was still on at ${c.late}. I know, because I got up for a glass of water.`],
  quiet: [() => "Not one commit. I knitted this one in my sleep, and so did you.", () => "Nothing at all. I had the radio on and waited.", () => "An empty day. Good. Did you eat something?"],
  fix: [(c) => `${c.count}, mostly mending. I have stockings like that.`, () => "Mend, mend, mend. At some point you buy a new one, dear.", (c) => `Still mending at ${c.last}. It was fine when I made it.`],
  feature: [() => "New things, new things. Wash them before you wear them.", (c) => `${c.count}, most of it new. Where are you going to put it all?`, () => "Something new again. The old one was perfectly good."],
  docs: [() => "You wrote it down. Nobody writes anything down any more.", () => "Letters all day, and not one of them to me."],
  test: [() => "You checked everything twice. I count my change twice as well.", (c) => `Checking until ${c.last}. That is how I pick a melon.`],
  chore: [() => "Chores. Somebody has to do them, and it was you.", (c) => `${c.count} of sweeping up. I would have started with the stairs.`],
  other: [() => "A bit of everything. You should see my sewing drawer.", (c) => `${c.count}, the last at ${c.last}. I nodded off somewhere in the middle.`, () => "I read it all and I still could not tell the neighbours what you do."],
};

function sleepRemark(commits, late, most, nth) {
  const sayings = SAYINGS[!commits.length ? "quiet" : late.length ? "late" : most];
  return sayings[nth % sayings.length]({ count: `${commits.length} commit${commits.length === 1 ? "" : "s"}`, last: commits.length ? clock(commits.at(-1).minute) : "", late: late.length ? clock(late[0].minute) : "" });
}

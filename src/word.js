import path from "node:path";
import { fileURLToPath } from "node:url";
import { createMemory } from "./agent/memory.js";
import { hashWord } from "./agent/permission.js";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
let word = "";
for await (const chunk of process.stdin) word += chunk;
word = word.trim();
if (word.length < 8) {
  console.error("Pick a magic word of at least eight characters and pipe it in.");
  process.exit(1);
}
await createMemory(process.env.NANA_STATE ?? path.join(root, "state")).write("door", hashWord(word));
console.log("She will remember the sound of it, not the word.");

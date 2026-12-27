import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { localTime } from "./engine/when.js";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

export async function takePortrait({ door, out, site, now = Date.now(), fetch = globalThis.fetch }) {
  const get = async (where) => {
    const res = await fetch(new URL(where, door));
    if (!res.ok) throw new Error(`${where} said ${res.status}`);
    return res;
  };
  const room = await (await get("api/sweaters")).json();
  const bag = await (await get("api/purse")).json();
  await cp(path.join(ROOT, "public"), out, { recursive: true });
  await cp(path.join(ROOT, "src/engine"), path.join(out, "engine"), { recursive: true });
  for (const dir of ["api", "pattern"]) await mkdir(path.join(out, dir), { recursive: true });
  const put = (name, body) => writeFile(path.join(out, name), body);
  await put("api/sweaters", JSON.stringify({ ...room, busy: false, waiting: [], portrait: localTime(now, room.zone).date }));
  await put("api/night", JSON.stringify({ busy: false, events: [] }));
  await put("api/purse", JSON.stringify(bag));
  for (const { slug } of room.sweaters) await put(`pattern/${slug}.pdf`, new Uint8Array(await (await get(`pattern/${slug}.pdf`)).arrayBuffer()));
  if (site) await put("index.html", (await readFile(path.join(out, "index.html"), "utf8")).replace(/https:\/\/[\w-]+\.sprites\.app\//g, site));
  await put(".nojekyll", "");
  return room.sweaters.map((s) => `${s.slug}, ${s.days.length} days`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [door, out, site] = process.argv.slice(2);
  if (!door || !out) {
    console.error("node src/portrait.js <her front door> <folder> [address where the picture will hang]");
    process.exit(2);
  }
  console.log((await takePortrait({ door, out, site })).join("\n"));
}

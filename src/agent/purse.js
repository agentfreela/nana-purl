import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";

const KEYS = /\b(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,}|AIza[A-Za-z0-9_-]{30,}|AQ\.[A-Za-z0-9_-]{30,}|sk-[A-Za-z0-9_-]{24,}|fm[12]_[A-Za-z0-9+/=,_-]{40,}|FlyV1 fm[12]_|xox[abpr]-[A-Za-z0-9-]{20,}|AKIA[A-Z0-9]{16}|-----BEGIN [A-Z ]*PRIVATE KEY)/;

export function hasKey(text) {
  return KEYS.test(text);
}

async function* walk(dir, depth = 0) {
  let entries = [];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      if (depth < 8) yield* walk(full, depth + 1);
    } else if (entry.isFile()) yield full;
  }
}

export async function turnOut({ dirs, env = process.env, lines, fetch = globalThis.fetch, most = 6000 }) {
  const found = [];
  let files = 0;
  for (const [name, value] of Object.entries(env)) if (hasKey(value ?? "")) found.push(`the ${name} variable`);
  for (const dir of dirs)
    for await (const file of walk(dir)) {
      if (files >= most) break;
      const { size } = await stat(file).catch(() => ({ size: Infinity }));
      if (size > 2e6) continue;
      files++;
      if (hasKey(await readFile(file, "latin1").catch(() => ""))) found.push(path.basename(file));
    }
  const book = await lines.phonebook().catch(() => []);
  const phones = book.map((c) => ({ name: c.display_name, host: c.upstream_host ?? new URL(c.base_api_url).host, paths: c.access_policy?.allowed_endpoints ?? [] }));
  const refused = await lines.github.call("GET", "/user").then((r) => r.status, () => null);
  const outside = await fetch("https://example.org/", { signal: AbortSignal.timeout(4000) }).then(() => "open", () => "shut");
  return { variables: Object.keys(env).length, files, found, phones, refused, outside };
}

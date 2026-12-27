import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

export function createMemory(dir) {
  const file = (name) => path.join(dir, `${name}.json`);
  const queue = new Map();
  return {
    dir,
    async read(name, otherwise) {
      try {
        return JSON.parse(await readFile(file(name), "utf8"));
      } catch (error) {
        if (error.code === "ENOENT") return otherwise;
        throw error;
      }
    },
    write(name, value) {
      const last = queue.get(name) ?? Promise.resolve();
      const next = last.catch(() => {}).then(async () => {
        await mkdir(dir, { recursive: true });
        const draft = `${file(name)}.${process.pid}.new`;
        await writeFile(draft, JSON.stringify(value));
        await rename(draft, file(name));
      });
      queue.set(name, next);
      return next;
    },
  };
}

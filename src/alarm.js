import { request } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const socketPath = path.join(process.env.NANA_STATE ?? path.join(root, "state"), "bell.sock");
const flags = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v ?? "1"]));

const ring = (left) => {
  const req = request({ socketPath, method: "POST", path: `/ring?${new URLSearchParams(flags)}` }, (res) => res.pipe(process.stdout));
  req.on("error", (error) => {
    if (left) return setTimeout(ring, 1000, left - 1);
    console.error(error.message);
    process.exitCode = 1;
  });
  req.end();
};

ring(20);

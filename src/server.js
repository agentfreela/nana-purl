import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { readFile, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { createLines } from "./agent/connectors.js";
import { openHouse } from "./agent/house.js";
import { createLifeline } from "./agent/lifeline.js";
import { createMemory } from "./agent/memory.js";
import { createNaps } from "./agent/naps.js";
import { createDoor } from "./agent/permission.js";
import { turnOut } from "./agent/purse.js";
import { knit } from "./engine/chart.js";
import { leaflet } from "./engine/leaflet.js";

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".json": "application/json; charset=utf-8" };
const HEADERS = {
  "Content-Security-Policy": "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.github.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};
const squeeze = promisify(gzip);

export async function loadShelf(root = ROOT) {
  const shelf = new Map();
  const sum = createHash("sha256");
  const put = async (dir, prefix) => {
    for (const name of (await readdir(path.join(root, dir))).sort()) {
      const type = TYPES[path.extname(name)];
      if (!type) continue;
      const body = await readFile(path.join(root, dir, name));
      sum.update(name).update(body);
      shelf.set(prefix + name, { type, body, small: await squeeze(body) });
    }
  };
  await put("public", "/");
  await put("src/engine", "/engine/");
  for (const name of (await readdir(path.join(root, "src/agent"))).sort()) sum.update(await readFile(path.join(root, "src/agent", name)));
  shelf.set("/", shelf.get("/index.html"));
  return { shelf, build: sum.digest("hex").slice(0, 12) };
}

function throttle(most, every, now = Date.now) {
  let hits = [];
  return () => {
    hits = hits.filter((at) => now() - at < every);
    if (hits.length >= most) return false;
    hits.push(now());
    return true;
  };
}

async function readBody(req) {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 4000) throw new Error("too long");
  }
  return text ? JSON.parse(text) : {};
}

export function createApp({ house, naps, shelf, purse, build }) {
  const calm = throttle(60, 60_000);
  const pinch = throttle(12, 60_000);
  let bag = null;

  const send = (res, status, body, headers = {}) => {
    const data = typeof body === "string" || body instanceof Uint8Array ? body : JSON.stringify(body);
    res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...HEADERS, ...headers });
    res.end(data);
  };

  const routes = {
    "GET /api/sweaters": () => ({ ...house.view(), naps: naps.view(), build }),
    "GET /api/night": () => house.events(),
    "GET /healthz": () => ({ ok: true, build }),
    "POST /api/peek": () => house.peek(),
    "GET /api/purse": async () => {
      if (!bag || Date.now() - bag.at > 300_000) bag = { at: Date.now(), ...(await purse()) };
      return bag;
    },
    "POST /api/answer": async (body) => house.basket.answer(String(body.id), body.yes === true, body.word),
    "POST /api/rip": async (body) => {
      const s = house.sweaters.get(String(body.slug));
      const top = s?.days.at(-1);
      if (!top) return { ok: false, problem: "there is nothing to pull out" };
      const item = await house.basket.put("rip_back", { slug: s.slug, date: top.date }, "you asked her to");
      return house.basket.answer(item.id, true, body.word);
    },
  };

  return async (req, res) => {
    const url = new URL(req.url, "http://nana");
    const key = `${req.method} ${url.pathname}`;
    try {
      if (req.method === "GET" || req.method === "HEAD") {
        const item = shelf.get(url.pathname);
        if (item) {
          const zipped = /\bgzip\b/.test(req.headers["accept-encoding"] ?? "");
          res.writeHead(200, { "Content-Type": item.type, "Cache-Control": "public, max-age=300", Vary: "Accept-Encoding", ...(zipped ? { "Content-Encoding": "gzip" } : {}), ...HEADERS });
          return res.end(req.method === "HEAD" ? undefined : zipped ? item.small : item.body);
        }
        const print = url.pathname.match(/^\/pattern\/([a-z0-9-]+)\.pdf$/);
        const s = print && house.sweaters.get(print[1]);
        if (s) return send(res, 200, leaflet(knit(s.days), s.days, { title: s.title, repo: s.repo }), { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="nana-purl-${s.slug}.pdf"` });
      }
      const route = routes[key];
      if (!route) return send(res, 404, { problem: "nothing in that drawer" });
      if (!calm() || (req.method === "POST" && !pinch())) return send(res, 429, { problem: "one at a time, dear" });
      send(res, 200, await route(req.method === "POST" ? await readBody(req) : null));
    } catch (error) {
      send(res, 500, { problem: error.message.slice(0, 160) });
    }
  };
}

export function createBell({ house, lifeline }) {
  return async (req, res) => {
    const url = new URL(req.url, "http://nana");
    if (req.method !== "POST" || url.pathname !== "/ring") return res.writeHead(404).end();
    res.end("She is up.\n");
    await lifeline.stayUp(20);
    await house.wake({ reason: url.searchParams.get("reason") ?? "alarm", early: url.searchParams.has("early"), only: url.searchParams.get("only") ?? undefined }).catch(() => {});
    await lifeline.rest();
  };
}

export async function main({ port = Number(process.env.PORT ?? 8080), dir = process.env.NANA_STATE ?? path.join(ROOT, "state") } = {}) {
  const memory = createMemory(dir);
  const config = JSON.parse(await readFile(path.join(ROOT, "nana.config.json"), "utf8"));
  const lines = createLines();
  const lifeline = createLifeline();
  const { shelf, build } = await loadShelf();
  const house = await openHouse({ config, memory, lines, lifeline, build, door: createDoor(await memory.read("door", null)) });
  const naps = createNaps({ memory, start: await memory.read("naps", null) });
  setInterval(() => naps.tick(), 1000);
  const purse = () => turnOut({ dirs: [ROOT, process.env.HOME].filter(Boolean), lines });
  createServer(createApp({ house, naps, shelf, purse, build })).listen(port, "0.0.0.0", () => console.log(`Nana is in, port ${port}, build ${build}`));
  const socket = path.join(dir, "bell.sock");
  await memory.write("hello", { at: Date.now(), build });
  await rm(socket, { force: true });
  createServer(createBell({ house, lifeline })).listen(socket);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

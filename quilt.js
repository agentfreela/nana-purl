import { eachBigStitch, eachSmallStitch } from "./engine/letters.js";
import { ASPECT } from "./fabric.js";

export const KNIT = 1;
export const PURL = 2;
export const GLOW = 16;

export function dye(hex, kind = KNIT) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return ((kind << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

export const recast = (colour, kind) => ((colour & 0xffffff) | (kind << 24)) >>> 0;

const SHADOW = [0, 0.34, 0.27, 0.2, 0.14, 0.09, 0.05];

export class Quilt {
  constructor(wide, tall) {
    Object.assign(this, { wide, tall, version: 0 });
    this.yarn = new Uint32Array(wide * tall);
    this.level = new Uint8Array(wide * tall);
    this.relief = new Float32Array(wide * tall).fill(1);
    this.shade = new Uint8Array(wide * tall);
    this.fine = new Uint32Array(wide * tall * 4);
  }

  copy(other) {
    this.yarn.set(other.yarn);
    this.level.set(other.level);
    this.relief.set(other.relief);
  }

  dot(x, y, colour, level, relief = 1) {
    if (x < 0 || y < 0 || x >= this.wide || y >= this.tall) return;
    const at = y * this.wide + x;
    this.yarn[at] = colour;
    this.level[at] = level;
    this.relief[at] = relief;
  }

  box(x, y, wide, tall, colour, level) {
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) this.dot(x + i, y + j, colour, level);
  }

  ball(cx, cy, r, pick, level) {
    const wide = Math.ceil(r / ASPECT);
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - wide); x <= cx + wide + 1; x++) {
        const dx = ((x - cx) * ASPECT) / r;
        const dy = (y - cy) / r;
        const d = dx * dx + dy * dy;
        if (d <= 1) this.dot(x, y, typeof pick === "function" ? pick(x, y, Math.sqrt(d)) : pick, level, 1.1 - 0.34 * (dx * 0.5 + dy * 0.75) - 0.2 * d);
      }
  }

  strand(points, colour, level, under) {
    let last = points[0];
    for (const p of points.slice(1)) {
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(p[0] - last[0]), Math.abs(p[1] - last[1]))));
      for (let i = 0; i <= steps; i++) {
        const x = Math.round(last[0] + ((p[0] - last[0]) * i) / steps);
        const y = Math.round(last[1] + ((p[1] - last[1]) * i) / steps);
        if (under) this.dot(x, y + 1, under, level);
        this.dot(x, y, colour, level);
      }
      last = p;
    }
  }

  bar(x0, y0, x1, y1, thick, pick, level) {
    const ax = (x1 - x0) * ASPECT;
    const ay = y1 - y0;
    const long = Math.hypot(ax, ay);
    const pad = thick + 1;
    for (let y = Math.floor(Math.min(y0, y1) - pad); y <= Math.max(y0, y1) + pad; y++)
      for (let x = Math.floor(Math.min(x0, x1) - pad); x <= Math.max(x0, x1) + pad; x++) {
        const px = (x - x0) * ASPECT;
        const py = y - y0;
        const along = (px * ax + py * ay) / long;
        const across = (px * -ay + py * ax) / long;
        const wide = thick * Math.min(1, Math.max(0, long - along) / (thick * 3.2) + 0.12);
        if (along >= 0 && along <= long && Math.abs(across) <= wide) this.dot(x, y, pick(across / thick, along), level, 1.08 - 0.22 * (across / thick) * Math.sign(ax || 1));
      }
  }

  rows(rows, x, y, dyes, level, relief) {
    for (let j = 0; j < rows.length; j++)
      for (let i = 0; i < rows[j].length; i++) {
        const colour = dyes[rows[j][i]];
        if (colour === undefined) continue;
        this.dot(x + i, y + j, colour, typeof level === "function" ? level(rows[j][i]) : level, relief ? relief[j * rows[j].length + i] : 1);
      }
  }

  big(word, x, y, colour, level) {
    eachBigStitch(word, (i, j) => this.dot(x + i, y + j, colour, level));
  }

  small(text, x, y, colour, level) {
    eachSmallStitch(text, (i, j) => this.dot(x + i, y + j, colour, level));
  }

  tuck(x, y, wide, tall, level) {
    for (let j = 0; j < tall; j++)
      for (let i = 0; i < wide; i++) {
        const at = (y + j) * this.wide + x + i;
        if (x + i >= 0 && x + i < this.wide && y + j >= 0 && y + j < this.tall) {
          this.level[at] = level;
          this.relief[at] = 1;
        }
      }
  }

  stitch(x, y, colour) {
    if (x >= 0 && y >= 0 && x < this.wide * 2 && y < this.tall * 2) this.fine[y * this.wide * 2 + x] = colour;
  }

  patch(x, y, wide, tall, colour) {
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) this.stitch(x + i, y + j, colour);
  }

  write(text, x, y, colour, bold = false, most = Infinity) {
    let shift = 0;
    let n = 0;
    for (const ch of text) {
      if (n++ >= most) break;
      if (ch === " ") {
        shift += 4;
        continue;
      }
      let w = 0;
      eachSmallStitch(ch, (i, j) => {
        this.stitch(x + shift + i, y + j, colour);
        if (bold) this.stitch(x + shift + i + 1, y + j, colour);
        w = Math.max(w, i);
      });
      shift += w + (bold ? 3 : 2);
    }
    return shift;
  }

  finish() {
    const { wide, tall, level, relief, shade } = this;
    for (let y = 0; y < tall; y++)
      for (let x = 0; x < wide; x++) {
        const at = y * wide + x;
        const here = level[at];
        let dark = 0;
        for (let k = 1; k <= 6; k++) {
          const i = x - ((k * 2) / 3 | 0);
          if (y < k || i < 0) break;
          const step = level[at - k * wide - ((k * 2) / 3 | 0)] - here;
          if (step > 0) dark += SHADOW[k] * Math.min(1, 0.35 + step * 0.2);
        }
        let v = 1 - Math.min(0.52, dark * 0.62);
        if ((y && level[at - wide] < here) || (x && level[at - 1] < here)) v += 0.12;
        else if ((y < tall - 1 && level[at + wide] < here) || (x < wide - 1 && level[at + 1] < here)) v -= 0.17;
        shade[at] = Math.max(20, Math.min(255, v * relief[at] * 128));
      }
    return this;
  }
}

export function puff(rows, groups, reach) {
  const wide = rows[0].length;
  const tall = rows.length;
  const out = new Float32Array(wide * tall).fill(1);
  for (const [letters, deep] of Object.entries(groups)) {
    const far = new Float32Array((wide + 2) * (tall + 2));
    const at = (x, y) => (y + 1) * (wide + 2) + x + 1;
    for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) if (letters.includes(rows[y][x])) far[at(x, y)] = 99;
    const near = (i, ...from) => {
      for (const [j, step] of from) far[i] = Math.min(far[i], far[j] + step);
    };
    const row = wide + 2;
    for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) near(at(x, y), [at(x - 1, y), ASPECT], [at(x, y - 1), 1], [at(x, y) - row - 1, 1.69], [at(x, y) - row + 1, 1.69]);
    for (let y = tall - 1; y >= 0; y--) for (let x = wide - 1; x >= 0; x--) near(at(x, y), [at(x + 1, y), ASPECT], [at(x, y + 1), 1], [at(x, y) + row + 1, 1.69], [at(x, y) + row - 1, 1.69]);
    const r = reach * deep;
    const high = (x, y) => Math.sqrt(1 - (1 - Math.min(1, far[at(x, y)] / r)) ** 2) * r;
    for (let y = 1; y < tall - 1; y++)
      for (let x = 1; x < wide - 1; x++) {
        if (!far[at(x, y)]) continue;
        const dx = (high(x + 1, y) - high(x - 1, y)) / (2 * ASPECT);
        const dy = (high(x, y + 1) - high(x, y - 1)) / 2;
        const lit = (dx * 0.42 + dy * 0.6 + 0.68) / Math.sqrt(1 + dx * dx + dy * dy);
        out[y * wide + x] = 0.66 + 0.5 * Math.max(0, Math.min(1.1, lit));
      }
  }
  return out;
}

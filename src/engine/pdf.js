const WIDTHS = {
  F1: "278 278 355 556 556 889 667 191 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 278 278 584 584 584 556 1015 667 667 722 722 667 611 778 722 278 500 667 556 833 722 778 667 778 722 667 611 722 667 944 667 667 611 278 278 278 469 556 333 556 556 500 556 556 278 556 556 222 222 500 222 833 556 556 556 556 333 500 278 556 500 722 500 500 500 334 260 334 584",
  F2: "278 333 474 556 556 889 722 238 333 333 389 584 278 333 278 278 556 556 556 556 556 556 556 556 556 556 333 333 584 584 584 611 975 722 722 722 722 667 611 778 722 278 556 722 611 833 722 778 667 778 722 667 611 722 667 944 667 667 611 333 278 333 584 556 333 556 611 556 611 556 333 611 611 278 278 556 278 889 611 611 611 611 389 556 333 611 556 778 556 556 500 389 280 389 584",
};

const widths = Object.fromEntries(Object.entries(WIDTHS).map(([k, v]) => [k, v.split(" ").map(Number)]));
const FONTS = { F1: "Helvetica", F2: "Helvetica-Bold" };

const n = (v) => String(Math.round(v * 100) / 100);
const ascii = (s) => String(s).replace(/[^\x20-\x7e]/g, "?");
const escape = (s) => ascii(s).replace(/[\\()]/g, (c) => `\\${c}`);

export function rgb(hex) {
  return [1, 3, 5].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ");
}

export function textWidth(text, size, font = "F1") {
  let w = 0;
  for (const c of ascii(text)) w += widths[font][c.charCodeAt(0) - 32];
  return (w * size) / 1000;
}

export function fold(text, size, wide, font = "F1") {
  const lines = [];
  let line = "";
  for (const word of ascii(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size, font) > wide) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export class Page {
  constructor(w = 612, h = 792) {
    this.w = w;
    this.h = h;
    this.ops = [];
    this.filled = null;
  }

  fill(hex) {
    if (this.filled !== hex) this.ops.push(`${rgb(hex)} rg`);
    this.filled = hex;
    return this;
  }

  rect(x, y, w, h, hex) {
    this.fill(hex).ops.push(`${n(x)} ${n(this.h - y - h)} ${n(w)} ${n(h)} re f`);
    return this;
  }

  line(x1, y1, x2, y2, width = 0.5, hex = "#23202A") {
    this.ops.push(`${n(width)} w ${rgb(hex)} RG ${n(x1)} ${n(this.h - y1)} m ${n(x2)} ${n(this.h - y2)} l S`);
    return this;
  }

  circle(x, y, r, hex, edge) {
    const k = 0.5523 * r;
    const cy = this.h - y;
    this.fill(hex).ops.push(
      `${edge ? `0.6 w ${rgb(edge)} RG ` : ""}${n(x + r)} ${n(cy)} m ${n(x + r)} ${n(cy + k)} ${n(x + k)} ${n(cy + r)} ${n(x)} ${n(cy + r)} c ${n(x - k)} ${n(cy + r)} ${n(x - r)} ${n(cy + k)} ${n(x - r)} ${n(cy)} c ${n(x - r)} ${n(cy - k)} ${n(x - k)} ${n(cy - r)} ${n(x)} ${n(cy - r)} c ${n(x + k)} ${n(cy - r)} ${n(x + r)} ${n(cy - k)} ${n(x + r)} ${n(cy)} c ${edge ? "b" : "f"}`,
    );
    return this;
  }

  text(x, y, text, size = 9, { font = "F1", hex = "#23202A", align = "left" } = {}) {
    const w = align === "left" ? 0 : textWidth(text, size, font);
    const left = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
    this.fill(hex).ops.push(`BT /${font} ${n(size)} Tf ${n(left)} ${n(this.h - y)} Td (${escape(text)}) Tj ET`);
    return this;
  }
}

export function build(pages, { title, author }) {
  const objects = [];
  const add = (body) => objects.push(body);
  add("<< /Type /Catalog /Pages 2 0 R >>");
  add(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(" ")}] >>`);
  add(`<< /F1 << /Type /Font /Subtype /Type1 /BaseFont /${FONTS.F1} /Encoding /WinAnsiEncoding >> /F2 << /Type /Font /Subtype /Type1 /BaseFont /${FONTS.F2} /Encoding /WinAnsiEncoding >> >>`);
  add(`<< /Title (${escape(title)}) /Author (${escape(author)}) >>`);
  for (const [i, page] of pages.entries()) {
    const stream = page.ops.join("\n");
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.w} ${page.h}] /Resources << /Font 3 0 R >> /Contents ${6 + i * 2} 0 R >>`);
    add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }
  let out = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const start = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Uint8Array.from(out, (c) => c.charCodeAt(0));
}

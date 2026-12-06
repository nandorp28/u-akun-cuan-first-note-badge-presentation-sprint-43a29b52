// FIRST NOTE — Badge Presentation Sprint
// Renders a high-fidelity Detail Passport presentation of the FIRST NOTE badge:
// a large stamp (music note + FIRST NOTE banner) with the name, Prelude Pass
// number and an 8-note melody, framed like a profile-page Detail Passport
// section. Pure stdlib: the only asset is font.bin.gz (DejaVu Sans Bold
// glyph bitmaps rendered at build time and shipped in this repo); the PNG is
// encoded here by hand. Writes exactly one file: $MAKEFUN_OUTPUT_DIR/entry.png.
//
// NOTE (honest limitation, see SUBMISSION record): no real SYMPHONY
// registration exists for this entry — the Binance Agentic Wallet pairing is
// dead and the baw CLI is not installed, so no live Detail Passport
// screenshot could be taken. This image is a rendered presentation, not a
// live screenshot.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const W = 1024;
const H = 1024;
const img = new Uint8Array(W * H * 3);

// ---------------------------------------------------------------- palette
const GOLD: RGB = [232, 193, 90];
const GOLD_DEEP: RGB = [212, 164, 55];
const GOLD_LIGHT: RGB = [245, 217, 138];
const CREAM: RGB = [244, 239, 226];
const MUTED: RGB = [154, 163, 199];
const PANEL: RGB = [21, 26, 62];
const PANEL_LINE: RGB = [46, 53, 104];
const NAVY: RGB = [20, 26, 61];
const DISC: RGB = [26, 32, 80];

type RGB = [number, number, number];

// ---------------------------------------------------------------- pixels
function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0];
  img[i + 1] = c[1];
  img[i + 2] = c[2];
}

function blendPx(x: number, y: number, c: RGB, a: number): void {
  // a: 0..255 coverage
  if (a <= 0) return;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  if (a >= 255) {
    img[i] = c[0];
    img[i + 1] = c[1];
    img[i + 2] = c[2];
    return;
  }
  const ia = 255 - a;
  img[i] = (c[0] * a + img[i] * ia) / 255 | 0;
  img[i + 1] = (c[1] * a + img[i + 1] * ia) / 255 | 0;
  img[i + 2] = (c[2] * a + img[i + 2] * ia) / 255 | 0;
}

function fillRect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) setPx(x, y, c);
  }
}

function hline(x0: number, x1: number, y: number, c: RGB, a = 255): void {
  for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) blendPx(x, y, c, a);
}

// Filled disc.
function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = Math.ceil(cy - r); y <= Math.floor(cy + r); y++) {
    const dy = y - cy;
    const dx = Math.sqrt(Math.max(0, r * r - dy * dy));
    for (let x = Math.ceil(cx - dx); x <= Math.floor(cx + dx); x++) setPx(x, y, c);
  }
}

// Ring: pixels whose distance from center is in [r0, r1].
function ring(cx: number, cy: number, r0: number, r1: number, c: RGB): void {
  for (let y = Math.ceil(cy - r1); y <= Math.floor(cy + r1); y++) {
    for (let x = Math.ceil(cx - r1); x <= Math.floor(cx + r1); x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d >= r0 && d <= r1) setPx(x, y, c);
    }
  }
}

// Filled ellipse, optionally rotated (radians).
function ellipse(cx: number, cy: number, rx: number, ry: number, rot: number, c: RGB): void {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const R = Math.max(rx, ry) + 2;
  for (let y = Math.ceil(cy - R); y <= Math.floor(cy + R); y++) {
    for (let x = Math.ceil(cx - R); x <= Math.floor(cx + R); x++) {
      const dx = x - cx;
      const dy = y - cy;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if ((u / rx) * (u / rx) + (v / ry) * (v / ry) <= 1) setPx(x, y, c);
    }
  }
}

// Even-odd scanline polygon fill. pts: [x, y][].
function poly(pts: number[][], c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) setPx(x, y, c);
    }
  }
}

// 4-point sparkle star.
function sparkle(cx: number, cy: number, r: number, c: RGB): void {
  const w = r * 0.28;
  poly(
    [
      [cx, cy - r],
      [cx + w, cy - w],
      [cx + r, cy],
      [cx + w, cy + w],
      [cx, cy + r],
      [cx - w, cy + w],
      [cx - r, cy],
      [cx - w, cy - w],
    ],
    c,
  );
}

// Rounded rect fill (SDF corners).
function rrect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB): void {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const dx = Math.max(x0 + r - x, 0, x - (x1 - r));
      const dy = Math.max(y0 + r - y, 0, y - (y1 - r));
      if (dx * dx + dy * dy <= r * r) setPx(x, y, c);
    }
  }
}

// Rounded rect outline (drawn as 4 edges + 4 quadrant corner arcs, 2px).
function arcStroke(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, c: RGB): void {
  for (let y = Math.ceil(cy - r1); y <= Math.floor(cy + r1); y++) {
    for (let x = Math.ceil(cx - r1); x <= Math.floor(cx + r1); x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d < r0 || d > r1) continue;
      let a = Math.atan2(y - cy, x - cx);
      if (a < 0) a += Math.PI * 2;
      if (a >= a0 && a <= a1) setPx(x, y, c);
    }
  }
}

function rrectStroke(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB): void {
  fillRect(x0 + r, y0, x1 - r, y0 + 2, c);
  fillRect(x0 + r, y1 - 2, x1 - r, y1, c);
  fillRect(x0, y0 + r, x0 + 2, y1 - r, c);
  fillRect(x1 - 2, y0 + r, x1, y1 - r, c);
  // corner arcs: TL 180-270deg, TR 270-360, BL 90-180, BR 0-90
  arcStroke(x0 + r, y0 + r, r - 2, r, Math.PI, Math.PI * 1.5, c);
  arcStroke(x1 - r, y0 + r, r - 2, r, Math.PI * 1.5, Math.PI * 2, c);
  arcStroke(x0 + r, y1 - r, r - 2, r, Math.PI * 0.5, Math.PI, c);
  arcStroke(x1 - r, y1 - r, r - 2, r, 0, Math.PI * 0.5, c);
}

// ---------------------------------------------------------------- font atlas
type Glyph = { adv: number; dx: number; dy: number; w: number; h: number; data: Uint8Array };
const glyphs = new Map<string, Glyph>();

function loadFont(): void {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const raw = zlib.gunzipSync(fs.readFileSync(path.join(here, "font.bin.gz")));
  if (raw.subarray(0, 4).toString("latin1") !== "FNTA") throw new Error("bad font atlas");
  const count = raw.readUInt32LE(4);
  const REC = 4 + 4 + 4 + 2 + 2 + 2 + 2 + 4; // cp,size,adv(f32),dx,dy,w,h,len
  let off = 8;
  const recs: { cp: number; size: number; adv: number; dx: number; dy: number; w: number; h: number; len: number }[] = [];
  for (let i = 0; i < count; i++) {
    recs.push({
      cp: raw.readUInt32LE(off),
      size: raw.readUInt32LE(off + 4),
      adv: raw.readFloatLE(off + 8),
      dx: raw.readInt16LE(off + 12),
      dy: raw.readInt16LE(off + 14),
      w: raw.readUInt16LE(off + 16),
      h: raw.readUInt16LE(off + 18),
      len: raw.readUInt32LE(off + 20),
    });
    off += REC;
  }
  let blobOff = off;
  for (const r of recs) {
    glyphs.set(r.cp + ":" + r.size, {
      adv: r.adv,
      dx: r.dx,
      dy: r.dy,
      w: r.w,
      h: r.h,
      data: raw.subarray(blobOff, blobOff + r.len),
    });
    blobOff += r.len;
  }
}

function textWidth(text: string, size: number, tracking = 0): number {
  let w = 0;
  for (const ch of text) {
    const g = glyphs.get(ch.codePointAt(0)! + ":" + size);
    if (!g) continue;
    w += g.adv + tracking;
  }
  return w - tracking;
}

// Draw text; (x, y) is the top-left of the ascender-top line. Returns width.
function drawText(text: string, x: number, y: number, size: number, c: RGB, tracking = 0): number {
  let pen = x;
  for (const ch of text) {
    const g = glyphs.get(ch.codePointAt(0)! + ":" + size);
    if (!g) {
      pen += size * 0.5;
      continue;
    }
    const gx = Math.round(pen + g.dx);
    const gy = Math.round(y + g.dy);
    for (let row = 0; row < g.h; row++) {
      for (let col = 0; col < g.w; col++) {
        const a = g.data[row * g.w + col];
        if (a) blendPx(gx + col, gy + row, c, a);
      }
    }
    pen += g.adv + tracking;
  }
  return pen - x - tracking;
}

function drawTextCentered(text: string, cx: number, y: number, size: number, c: RGB, tracking = 0): number {
  const w = textWidth(text, size, tracking);
  return drawText(text, Math.round(cx - w / 2), y, size, c, tracking);
}

// ---------------------------------------------------------------- background
function paintBackground(): void {
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1);
    const r = 16 + (10 - 16) * t;
    const g = 20 + (12 - 20) * t;
    const b = 46 + (34 - 46) * t;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      img[i] = r;
      img[i + 1] = g;
      img[i + 2] = b;
    }
  }
  // soft indigo glow behind the stamp
  const gx = 512;
  const gy = 410;
  const R = 430;
  for (let y = Math.max(0, gy - R); y < Math.min(H, gy + R); y++) {
    for (let x = Math.max(0, gx - R); x < Math.min(W, gx + R); x++) {
      const d = Math.hypot(x - gx, y - gy) / R;
      if (d >= 1) continue;
      const f = (1 - d) * (1 - d) * 26;
      const i = (y * W + x) * 3;
      img[i] = Math.min(255, img[i] + f * 0.55);
      img[i + 1] = Math.min(255, img[i + 1] + f * 0.7);
      img[i + 2] = Math.min(255, img[i + 2] + f * 1.0);
    }
  }
  // faint staff lines drifting across the top, like sheet music
  for (let k = 0; k < 5; k++) {
    const y = 210 + k * 13;
    for (let x = 0; x < W; x++) blendPx(x, y, [120, 130, 190], 14);
  }
}

// ---------------------------------------------------------------- header
function paintHeader(): void {
  // brand disc + wordmark
  disc(92, 46, 20, GOLD);
  ellipse(88, 44, 7, 5, -0.35, NAVY);
  fillRect(93, 26, 96, 48, NAVY);
  drawText("SYMPHONY", 124, 30, 32, CREAM, 2);
  drawText("PRELUDE", 124, 62, 28, GOLD, 6);
  drawText("SOUNDCHECK", 960 - textWidth("SOUNDCHECK", 28, 4), 34, 28, MUTED, 4);
  // hairline under the bar
  for (let x = 0; x < W; x++) blendPx(x, 92, PANEL_LINE, 255);
}

// ---------------------------------------------------------------- stamp
function paintStamp(): void {
  const cx = 512;
  const cy = 412;
  const R = 196;
  // drop shadow
  disc(cx + 6, cy + 10, R + 4, [5, 6, 18]);
  // seal body
  disc(cx, cy, R, DISC);
  ring(cx, cy, R - 12, R, GOLD);
  ring(cx, cy, R - 26, R - 24, GOLD_DEEP);
  // sparkles on the ring
  sparkle(cx - 150, cy - 128, 16, GOLD_LIGHT);
  sparkle(cx + 150, cy - 128, 16, GOLD_LIGHT);
  sparkle(cx - 178, cy + 60, 10, GOLD);
  sparkle(cx + 178, cy + 60, 10, GOLD);

  // big eighth-note, upper half of the disc
  const nx = cx - 8;
  const ny = 316;
  ellipse(nx, ny, 34, 24, -0.35, GOLD);
  fillRect(nx + 24, ny - 118, nx + 30, ny + 2, GOLD); // stem
  poly(
    [
      [nx + 30, ny - 118],
      [nx + 78, ny - 88],
      [nx + 78, ny - 58],
      [nx + 30, ny - 84],
    ],
    GOLD,
  ); // flag

  // gold ribbon banner across the middle: FIRST NOTE
  const bx0 = 236;
  const bx1 = 788;
  const by0 = 372;
  const by1 = 456;
  // folded ends
  poly([[bx0, by0], [bx0 - 26, by0 + 18], [bx0, by1], [bx0 + 26, by1 - 18]], GOLD_DEEP);
  poly([[bx1, by0], [bx1 + 26, by0 + 18], [bx1, by1], [bx1 - 26, by1 - 18]], GOLD_DEEP);
  // banner body with a subtle vertical shade
  for (let y = by0; y < by1; y++) {
    const t = (y - by0) / (by1 - by0);
    const c: RGB = [
      240 + (214 - 240) * t,
      205 + (166 - 205) * t,
      110 + (58 - 110) * t,
    ];
    for (let x = bx0; x < bx1; x++) setPx(x, y, c);
  }
  drawTextCentered("FIRST NOTE", cx, 388, 64, NAVY, 2);
  // small line under the banner, inside the disc
  drawTextCentered("SYMPHONY PRELUDE", cx, 492, 28, GOLD, 2);
}

// ---------------------------------------------------------------- details card
function paintDetails(): void {
  const x0 = 64;
  const x1 = 960;
  const y0 = 648;
  const y1 = 956;
  rrect(x0, y0, x1, y1, 18, PANEL);
  rrectStroke(x0, y0, x1, y1, 18, PANEL_LINE);
  // row separators
  for (let x = x0 + 24; x < x1 - 24; x++) blendPx(x, 748, PANEL_LINE, 255);
  for (let x = x0 + 24; x < x1 - 24; x++) blendPx(x, 848, PANEL_LINE, 255);

  const labelX = 100;
  const valueX = 400;
  // NAME
  drawText("NAME", labelX, 684, 28, GOLD, 3);
  drawText("tendzo.ai", valueX, 664, 80, CREAM);
  // PRELUDE PASS
  drawText("PRELUDE PASS", labelX, 784, 28, GOLD, 3);
  drawText("№ 0042", valueX, 764, 80, CREAM);
  // MELODY — staff + 8 notes + letter names
  drawText("MELODY", labelX, 888, 28, GOLD, 3);
  const staffX0 = valueX;
  const staffX1 = 920;
  const staffTop = 872;
  const gap = 11;
  for (let k = 0; k < 5; k++) {
    const y = staffTop + k * gap;
    for (let x = staffX0; x < staffX1; x++) blendPx(x, y, CREAM, 150);
  }
  // melody: C D E G A G E D (diatonic steps above C)
  const notes = [0, 1, 2, 4, 5, 4, 2, 1];
  const names = ["C", "D", "E", "G", "A", "G", "E", "D"];
  const bottomLine = staffTop + 4 * gap; // 920
  const stepPx = gap / 2; // 6
  const xs: number[] = [];
  for (let i = 0; i < 8; i++) {
    xs.push(staffX0 + 28 + i * ((staffX1 - staffX0 - 56) / 7));
  }
  const beamY = staffTop - 20;
  // stems + beam
  for (let i = 0; i < 8; i++) {
    const ny = bottomLine - notes[i] * stepPx;
    fillRect(Math.round(xs[i]) + 8, beamY, Math.round(xs[i]) + 12, Math.round(ny) + 2, GOLD);
  }
  fillRect(Math.round(xs[0]) + 8, beamY, Math.round(xs[7]) + 12, beamY + 7, GOLD);
  // note heads + letters
  for (let i = 0; i < 8; i++) {
    const ny = bottomLine - notes[i] * stepPx;
    ellipse(xs[i], ny, 12, 8.5, -0.35, GOLD);
    drawTextCentered(names[i], xs[i], 924, 28, GOLD_LIGHT, 0);
  }
}

// ---------------------------------------------------------------- footer
function paintFooter(): void {
  drawTextCentered("SYMPHONY PRELUDE · FIRST NOTE", 512, 978, 28, MUTED, 4);
}

// ---------------------------------------------------------------- section title
function paintSectionTitle(): void {
  drawText("DETAIL PASSPORT", 64, 122, 56, CREAM, 2);
  for (let y = 186; y < 189; y++) {
    for (let x = 64; x < 960; x++) setPx(x, y, GOLD_DEEP);
  }
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function encodePng(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(img.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- main
function main(): void {
  loadFont();
  paintBackground();
  paintHeader();
  paintSectionTitle();
  paintStamp();
  paintDetails();
  paintFooter();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const png = encodePng();
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
  console.log(`wrote ${path.join(outDir, "entry.png")} (${png.length} bytes, ${W}x${H})`);
}

main();

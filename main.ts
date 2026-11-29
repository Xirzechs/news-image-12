// The World Today — 28 November 2026
// A newspaper front page summing up Saturday 28 November 2026 world news.
// Drawn from scratch with Node's standard library only: a tiny 5x7 bitmap
// font, a software rasteriser, and a hand-rolled PNG encoder (zlib + CRC32).
// Fully deterministic: same bytes on every run.
//
// SOURCES (every figure on the image was checked against the actual release):
//  - Kunar school blast, 10 killed / 110 wounded: Associated Press, 28 Nov 2026
//    (early Reuters wire said 7 killed / 99 wounded; AP's updated toll is used)
//  - Victoria state election, Coalition landslide, Jess Wilson 51st premier,
//    Ben Carroll loses Niddrie after 123 days: AAP / ABC News, 28 Nov 2026
//  - Taiwan local elections (KMT 11, DPP 10, independent 1) and nuclear
//    referendum (7,434,677 yes / 4,557,768 no, 62.79% turnout): Taiwan Central
//    Election Commission count, via AP / Focus Taiwan, 28-29 Nov 2026
//  - Ukraine drone night, Russia's 1,246 claim, at least 10 civilians killed (AP, 28 Nov 2026 — updated toll; earlier wires said nine):
//    Reuters, 28 Nov 2026 (the 1,246 figure is Moscow's claim, not verified)
//  - Falklands oil drilling, ITLOS 18-3: International Tribunal for the Law
//    of the Sea, 28 Nov 2026
//  - Myanmar wedding airstrike, about 20 killed: witnesses via AP, 28 Nov 2026
//  - Saudi missile intercept, third weapon type in 72 hours: Saudi-led
//    coalition statement, 28 Nov 2026
//  - Markets, Fri 27 Nov closes (Thanksgiving half session): S&P 500 7,297.49
//    +1.60%, Dow 50,774.94 +1.18%, Nasdaq 24,129.50 +2.31% (AP); Brent Jan
//    settlement $95.44, -1.17% on the day, +3.10% on the week, WTI $83.08
//    (Wall Street Journal settlements via EnergyNow). Note: some outlets
//    quoted Brent at $96.19/$96.57 for other contracts; the WSJ settlement
//    is used here.
// UNVERIFIED / LEFT OUT: gold $3,653.45 (+2.45%) appeared only in a single
// social-media infographic — not printed. Germany's 2027 budget vote and the
// Apple/OpenAI trade-secret claims lacked a solid primary source in time.

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

const W = 1024;
const H = 1024;

// ---- palette: warm newsprint, ink, signal red, deep blue ----
const PAPER: RGB = [247, 243, 232];
const INK: RGB = [26, 26, 26];
const RED: RGB = [163, 22, 33];
const BLUE: RGB = [29, 78, 137];
const GREY: RGB = [120, 116, 108];
const LIGHT: RGB = [232, 226, 210];
const WHITE: RGB = [255, 255, 255];

type RGB = [number, number, number];

// ---- 5x7 bitmap font, written by hand. Each glyph is 7 rows of 5 cells,
// "#" = ink, "." = empty. Covers A-Z, a-z, 0-9 and common punctuation. ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "11110", "10001", "10001", "11110", "10000", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11100", "01000", "01000", "01000", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "01010", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "–": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "—": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "•": ["00000", "00000", "01100", "01100", "01100", "00000", "00000"],
  "·": ["00000", "00000", "00000", "01100", "01100", "00000", "00000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  "é": ["00010", "00100", "01110", "10001", "11111", "10000", "01110"],
};

const BLANK = ["00000", "00000", "00000", "00000", "00000", "00000", "00000"];

// ---- software rasteriser over a raw RGB buffer ----
const px = Buffer.alloc(W * H * 3);
function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) setPx(i, j, c);
  }
}
function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: RGB, t = 1): void {
  fillRect(x, y, t, h, c);
}

// ---- text: one glyph cell is 6 units wide (5 + 1 spacing), 7 tall ----
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of s) {
    const g = FONT[ch] ?? BLANK;
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
    }
    cx += 6 * scale;
  }
}
function drawTextCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}
function drawTextRight(s: string, right: number, y: number, scale: number, c: RGB): void {
  drawText(s, right - textWidth(s, scale), y, scale, c);
}

// Word-wrap plain text to a pixel width; returns lines (no hyphenation).
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur === "" ? w : cur + " " + w;
    if (textWidth(test, scale) <= maxW) {
      cur = test;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// Draw a wrapped paragraph; returns the y just below the last line.
function para(s: string, x: number, y: number, maxW: number, scale: number, c: RGB, leading: number): number {
  const lines = wrap(s, maxW, scale);
  let yy = y;
  for (const ln of lines) {
    drawText(ln, x, yy, scale, c);
    yy += leading;
  }
  return yy;
}

// A section tag: small coloured bar with white label, then a headline below.
function tag(x: number, y: number, label: string, c: RGB): number {
  const w = textWidth(label, 2) + 20;
  fillRect(x, y, w, 24, c);
  drawText(label, x + 10, y + 5, 2, WHITE);
  return y + 24;
}

// ---- PNG encoder: 8-bit RGB, no filter, zlib level 9 (deterministic) ----
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0; // filter: none
    px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", deflateSync(raw, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- the front page ----
const MX = 36; // margin
const CW = W - MX * 2; // 952 content width

fillRect(0, 0, W, H, PAPER);

// Masthead
hline(MX, 26, CW, INK, 3);
hline(MX, 32, CW, INK, 1);
drawTextCentered("THE WORLD TODAY", W / 2, 46, 9, INK);
hline(MX, 118, CW, INK, 2);
drawText("SATURDAY 28 NOVEMBER 2026", MX, 130, 3, INK);
drawTextRight("ONE DAY — ONE PAGE", MX + CW, 130, 3, RED);
hline(MX, 158, CW, INK, 2);
hline(MX, 162, CW, INK, 1);

// ---- LEAD: Kunar school blast (AP: 10 killed, 110 wounded) ----
let y = tag(MX, 176, "DISASTER · AFGHANISTAN", RED);
drawText("BLAST BESIDE SCHOOL", MX, 214, 5, INK);
drawText("KILLS 10 IN KUNAR", MX, 258, 5, INK);
para(
  "An explosion at a mining explosives depot beside a primary and middle school in Asadabad killed 10 people — most of them children — and wounded 110 on Saturday morning. Officials blame negligence at the depot.",
  MX, 312, CW, 2, INK, 20,
);
// stat band
fillRect(MX, 372, CW, 44, INK);
drawTextCentered("10 KILLED  •  110 WOUNDED  •  MOST OF THEM CHILDREN  •  BLAST AT 10 A.M.", W / 2, 387, 2, WHITE);
hline(MX, 432, CW, INK, 2);

// ---- ROW 2: two big politics stories ----
const COLW = 466;
const RX = MX + COLW + 20; // 522
y = 446;
tag(MX, y, "POLITICS · AUSTRALIA", BLUE);
tag(RX, y, "POLITICS · TAIWAN", BLUE);
drawText("WILSON ENDS 12 YEARS", MX, 482, 3, INK);
drawText("OF LABOR IN VICTORIA", MX, 510, 3, INK);
drawText("KMT HOLDS TAIPEI AS", RX, 482, 3, INK);
drawText("TAIWAN VOTES NUCLEAR", RX, 510, 3, INK);
para(
  "The Liberal–National Coalition swept to a landslide in Victoria's state election. Jess Wilson, 36, becomes the state's 51st premier — its first woman elected to the job. Labor leader Ben Carroll lost his own seat of Niddrie after just 123 days as premier.",
  MX, 544, COLW, 2, INK, 19,
);
para(
  "The Kuomintang kept Taipei and New Taipei in local elections, winning 11 of 22 mayoralties to the DPP's 10. Voters also passed a referendum to scrap the nuclear-free energy policy: 7.43m yes to 4.56m no, on 62.79% turnout.",
  RX, 544, COLW, 2, INK, 19,
);
vline(MX + COLW + 10, 446, 214, GREY, 1);
hline(MX, 680, CW, INK, 2);

// ---- ROW 3: four conflict / justice stories, 2 x 2 ----
const CELLW = 466;
const CY1 = 690;
const CY2 = 802; // +16: Ukraine body now wraps to 3 lines (ends y=800); keeps a gap above the CY2 tags
function cell(x: number, cy: number, tagLabel: string, color: RGB, head: string, body: string): void {
  tag(x, cy, tagLabel, color);
  drawText(head, x, cy + 32, 3, INK);
  para(body, x, cy + 60, CELLW, 2, INK, 18);
}
cell(MX, CY1, "CONFLICT · UKRAINE", RED, "RUSSIA: 1,246 DRONES",
  "Moscow claims 1,246 drones downed; unverified. At least 10 civilians killed.");
cell(RX, CY1, "JUSTICE · FALKLANDS", BLUE, "TRIBUNAL REJECTS OIL BID",
  "ITLOS voted 18-3 it lacked jurisdiction; drilling can proceed.");
cell(MX, CY2, "CONFLICT · MYANMAR", RED, "WEDDING AIRSTRIKE KILLS 20",
  "Witnesses said about 20 died, including children, at a wedding venue.");
cell(RX, CY2, "CONFLICT · GULF", RED, "RIYADH MISSILE INTERCEPTED",
  "A Houthi cruise missile destroyed; third weapon type in 72 hours.");
vline(MX + COLW + 10, CY1, 206, GREY, 1);
hline(MX, 896, CW, INK, 1);

// ---- ALSO TODAY strip ----
drawText("ALSO TODAY: SPAIN VOTES SUNDAY • TWO MSF STAFF KILLED IN GAZA", MX, 904, 2, INK);

// ---- MARKETS strip: Fri 27 Nov closes, Thanksgiving half session ----
fillRect(MX, 928, CW, 56, INK);
drawText("MARKETS — WALL STREET'S BEST WEEK IN OVER A YEAR", MX + 12, 936, 2, WHITE);
drawText("S&P 500 7,297.49 +1.6%  •  DOW 50,774.94 +1.2%  •  NASDAQ 24,129.50 +2.3%", MX + 12, 954, 2, WHITE);
drawText("BRENT $95.44 -1.2% FRI, +3.1% WK  •  WTI $83.08 -0.7%", MX + 12, 970, 2, WHITE);

// ---- footer: sources ----
drawText("Sources: AP · Reuters · AAP · Taiwan CEC · WSJ, 28 Nov 2026", MX, 988, 2, GREY);
drawText("1,246 drones is Russia's claim; Myanmar toll is witnesses' estimate.", MX, 1006, 2, GREY);

// ---- write it out ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), encodePNG());

import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { CAT_FRAMES, CAT_PALETTE, SPRITE_H, SPRITE_W, assertCatSprites } from "../src/components/cat-sprites";

const SCALE = Number(process.env.CAT_SCALE ?? 8);
const PAD = 12;
const LABEL = 14;

assertCatSprites();

const snow = hex("#f7fbff");
const night = hex("#07111f");

const frames = CAT_FRAMES.map((frame) => ({
  name: frame.name,
  snow: render(frame.rows, snow),
  night: render(frame.rows, night),
}));

const outDir = process.env.CAT_OUT ?? "/tmp/cat-frames";
mkdirSync(outDir, { recursive: true });
mkdirSync("/opt/cursor/artifacts", { recursive: true });

for (const frame of frames) {
  writeFileSync(`${outDir}/${frame.name}-snow.png`, encodePng(SPRITE_W * SCALE, SPRITE_H * SCALE, frame.snow));
  writeFileSync(`${outDir}/${frame.name}-night.png`, encodePng(SPRITE_W * SCALE, SPRITE_H * SCALE, frame.night));
}

const cellW = SPRITE_W * SCALE + PAD * 2;
const cellH = SPRITE_H * SCALE + PAD + LABEL;
const cols = frames.length;
const sheetW = cols * cellW;
const sheetH = cellH * 2;
const sheet = Buffer.alloc(sheetW * sheetH * 4, 0);

for (let index = 0; index < frames.length; index += 1) {
  blit(sheet, sheetW, frames[index]!.night, index * cellW + PAD, LABEL, night);
  blit(sheet, sheetW, frames[index]!.snow, index * cellW + PAD, cellH + LABEL, snow);
}

writeFileSync("/opt/cursor/artifacts/cat-contact-sheet.png", encodePng(sheetW, sheetH, sheet));
console.log(`wrote ${frames.length} frames and contact sheet`);

function render(rows: readonly string[], background: [number, number, number, number]): Buffer {
  const width = SPRITE_W * SCALE;
  const height = SPRITE_H * SCALE;
  const rgba = Buffer.alloc(width * height * 4);
  for (let y = 0; y < SPRITE_H; y += 1) {
    const row = rows[y] ?? "";
    for (let x = 0; x < SPRITE_W; x += 1) {
      const pixel = row[x] ?? ".";
      const color = pixel === "." ? background : hex(CAT_PALETTE[pixel] ?? "#ff00ff");
      for (let py = 0; py < SCALE; py += 1) {
        for (let px = 0; px < SCALE; px += 1) {
          const offset = ((y * SCALE + py) * width + (x * SCALE + px)) * 4;
          rgba[offset] = color[0];
          rgba[offset + 1] = color[1];
          rgba[offset + 2] = color[2];
          rgba[offset + 3] = 255;
        }
      }
    }
  }
  return rgba;
}

function blit(
  dest: Buffer,
  destW: number,
  src: Buffer,
  dx: number,
  dy: number,
  background: [number, number, number, number],
) {
  const srcW = SPRITE_W * SCALE;
  const srcH = SPRITE_H * SCALE;
  for (let y = 0; y < srcH; y += 1) {
    for (let x = 0; x < srcW; x += 1) {
      const si = (y * srcW + x) * 4;
      const di = ((dy + y) * destW + (dx + x)) * 4;
      dest[di] = src[si] ?? background[0];
      dest[di + 1] = src[si + 1] ?? background[1];
      dest[di + 2] = src[si + 2] ?? background[2];
      dest[di + 3] = 255;
    }
  }
}

function hex(value: string): [number, number, number, number] {
  return [
    Number.parseInt(value.slice(1, 3), 16),
    Number.parseInt(value.slice(3, 5), 16),
    Number.parseInt(value.slice(5, 7), 16),
    255,
  ];
}

function encodePng(width: number, height: number, rgba: Buffer): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function chunk(type: string, data: Buffer): Buffer {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, crc]);
}

function crc32(buffer: Buffer): number {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return ~crc >>> 0;
}

import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";

const require = createRequire("/tmp/imgtools/package.json");
const sharp = require("sharp");

const OUT = "public/cat";
mkdirSync("/tmp/gait", { recursive: true });


const OUTLINE = [39, 40, 46, 255];

// Hinge each foot at the top of its own pixels so the thigh stays put and the
// paw swings. dx < 0 reaches forward (the cat faces left). dy < 0 lifts.
const WALK_LEGS = {
  FL: { x0: 0, x1: 14, y0: 38 },
  FR: { x0: 15, x1: 24, y0: 38 },
  HL: { x0: 25, x1: 34, y0: 38 },
  HR: { x0: 36, x1: 49, y0: 37 },
};

// A cat's walk is a lateral sequence: hind left, fore left, hind right,
// fore right, each a quarter cycle apart. Each paw is planted for six frames
// and slides back 1px per frame (the body moves forward over it), then lifts
// and swings forward for two frames. PixelCat moves the body 2 screen px (1
// sprite px at 2x) per frame, so planted paws stay put on the ground.
// The cat faces left: dx < 0 is forward, dx > 0 is back. dy < 0 lifts.
const STRIDE = [0, 1, 2, 3, 4, 5, 3, 1];
const LIFT = [0, 0, 0, 0, 0, 0, -3, -2];
// FL sits at the sprite's left edge, so it never reaches past dx 0; the other
// legs are centred on their drawn position.
const LEG_BASE = { FL: 0, FR: -2, HL: -2, HR: -2 };
const LEG_PHASE = { HL: 0, FL: 2, HR: 4, FR: 6 };
const WALK_TAIL = [[0, 0], [-1, 0], [0, -1], [1, 0], [1, 1], [0, 0], [-1, 0], [0, 0]];
const WALK_BOBS = [0, 1, 1, 0, 0, 1, 1, 0];

const WALK = Array.from({ length: 8 }, (_, frame) => {
  const spec = { bob: WALK_BOBS[frame], tail: WALK_TAIL[frame] };
  for (const leg of Object.keys(LEG_PHASE)) {
    const k = (frame - LEG_PHASE[leg] + 8) % 8;
    spec[leg] = [STRIDE[k] + LEG_BASE[leg], LIFT[k]];
  }
  return spec;
});

// Left forepaw only, kept as one bitmap. The right toes stay planted.
const PLAY_PAW = (x, y) => x <= 26 && y >= 39;
const PLAY_WRIST = [26, 42];
const PLAY = [
  { paw: [0, 0], bob: 0, lunge: 0, tail: [0, 0], yarn: 0 },
  { paw: [0, 0], bob: 0, lunge: 0, tail: [0, 0], yarn: 0 },
  { paw: [2, 0], bob: 0, lunge: 0, tail: [1, 0], yarn: 0 },
  { paw: [-4, 0], bob: 0, lunge: -1, tail: [0, 0], yarn: 0 },
  { paw: [-5, 0], bob: 0, lunge: -1, tail: [-1, 0], yarn: 1 },
  { paw: [-2, -3], bob: 1, lunge: 0, tail: [0, -1], yarn: 1 },
  { paw: [-4, -1], bob: 0, lunge: -1, tail: [1, 0], yarn: 2 },
  { paw: [0, 0], bob: 0, lunge: 0, tail: [0, 0], yarn: 0 },
];

function loadRaw(path) {
  return sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

function blank(w, h) {
  return Buffer.alloc(w * h * 4);
}

function get(data, w, x, y) {
  const i = (y * w + x) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

function set(buf, w, h, x, y, color) {
  if (x < 0 || y < 0 || x >= w || y >= h) return;
  const i = (y * w + x) * 4;
  if ((color[3] ?? 255) < 250 && buf[i + 3] > color[3]) return;
  buf[i] = color[0];
  buf[i + 1] = color[1];
  buf[i + 2] = color[2];
  buf[i + 3] = color[3] ?? 255;
}

function opaque(color) {
  return color[3] >= 128;
}

function isOutline(color) {
  return color[0] < 70 && color[1] < 70 && color[2] < 80;
}

function isGrey(color) {
  const [r, g, b, a] = color;
  if (a < 128) return false;
  return b > 100 && g > 90 && r < 160 && Math.abs(r - g) < 30;
}

function same(a, b) {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

function extractBox(data, w, h, box) {
  const pts = [];
  for (let y = box.y0; y < h; y += 1) {
    for (let x = box.x0; x <= box.x1; x += 1) {
      const color = get(data, w, x, y);
      if (!opaque(color) || isGrey(color)) continue;
      pts.push({ x, y, color });
    }
  }
  return pts;
}

function extractPred(data, w, h, pred) {
  const pts = [];
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (!pred(x, y)) continue;
      const color = get(data, w, x, y);
      if (!opaque(color) || isGrey(color)) continue;
      pts.push({ x, y, color });
    }
  }
  return pts;
}

function placeExact(buf, fw, fh, pts, ox, oy) {
  const fills = pts.filter((p) => !isOutline(p.color));
  const lines = pts.filter((p) => isOutline(p.color));
  for (const p of fills) set(buf, fw, fh, p.x + ox, p.y + oy, p.color);
  for (const p of lines) set(buf, fw, fh, p.x + ox, p.y + oy, p.color);
}

function placeShear(buf, fw, fh, pts, yHip, yToe, dx, dy, bob, ox, oy) {
  const yFoot = yToe - 2;
  const span = Math.max(1, yFoot - 1 - yHip);
  const ordered = pts.slice().sort((a, b) => Number(isOutline(a.color)) - Number(isOutline(b.color)));
  for (const p of ordered) {
    const t = p.y >= yFoot - 1 ? 1 : Math.min(1, Math.max(0, (p.y - yHip) / span));
    set(
      buf,
      fw,
      fh,
      Math.round(p.x + dx * t) + ox,
      Math.round(p.y - bob * (1 - t) + dy * t) + oy,
      p.color,
    );
  }
}

function closeGaps(buf, w, h) {
  const src = Buffer.from(buf);
  const at = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return null;
    const i = (y * w + x) * 4;
    if (src[i + 3] < 128) return null;
    return [src[i], src[i + 1], src[i + 2], src[i + 3]];
  };
  for (let y = 1; y < h - 1; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      if (at(x, y)) continue;
      const up = at(x, y - 1);
      const down = at(x, y + 1);
      const left = at(x - 1, y);
      const right = at(x + 1, y);
      if (up && down && same(up, down)) set(buf, w, h, x, y, up);
      else if (left && right && same(left, right)) set(buf, w, h, x, y, left);
    }
  }
}

function renderWalk(src, spec) {
  const { data, info } = src;
  const w = info.width;
  const h = info.height;
  const padL = 8;
  const padT = 4;
  const fw = w + padL + 8;
  const fh = h + padT + 3;
  const buf = blank(fw, fh);
  const still = spec.bob === 0 && spec.tail[0] === 0 && spec.tail[1] === 0
    && Object.keys(WALK_LEGS).every((name) => spec[name][0] === 0 && spec[name][1] === 0);
  if (still) {
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const color = get(data, w, x, y);
        if (!opaque(color)) continue;
        set(buf, fw, fh, x + padL, y + padT, color);
      }
    }
    return { buf, w: fw, h: fh };
  }
  const legs = {};
  for (const name of Object.keys(WALK_LEGS)) legs[name] = extractBox(data, w, h, WALK_LEGS[name]);
  const tail = extractPred(data, w, h, (x, y) => x >= 43 && y <= 11);
  const inLeg = (x, y, color) => {
    if (isGrey(color)) return false;
    return Object.values(WALK_LEGS).some((box) => x >= box.x0 && x <= box.x1 && y >= box.y0);
  };
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const color = get(data, w, x, y);
      if (!opaque(color)) continue;
      if ((x >= 43 && y <= 11) || inLeg(x, y, color)) continue;
      set(buf, fw, fh, x + padL, y + padT - spec.bob, color);
    }
  }
  // Grey belly stays with the body; non-grey pixels inside a leg box were skipped above.
  for (const name of ["HR", "HL", "FR", "FL"]) {
    const pts = legs[name];
    if (!pts.length) continue;
    const [dx, dy] = spec[name];
    const yToe = Math.max(...pts.map((p) => p.y));
    const yHip = WALK_LEGS[name].y0;
    if (dx === 0 && dy === 0 && spec.bob === 0) placeExact(buf, fw, fh, pts, padL, padT);
    else placeShear(buf, fw, fh, pts, yHip, yToe, dx, dy, spec.bob, padL, padT);
  }
  const [tx, ty] = spec.tail;
  if (tx === 0 && ty === 0 && spec.bob === 0) placeExact(buf, fw, fh, tail, padL, padT);
  else {
    const moved = tail.map((p) => {
      const t = Math.min(1, Math.max(0, (11 - p.y) / 8));
      return { x: p.x + tx * t, y: p.y - spec.bob + ty * t, color: p.color };
    });
    placeExact(
      buf,
      fw,
      fh,
      moved.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), color: p.color })),
      padL,
      padT,
    );
  }
  closeGaps(buf, fw, fh);
  solidify(buf, fw, fh, padT + 34);
  return { buf, w: fw, h: fh };
}

function bridgePaw(buf, fw, fh, ox, oy, dx, dy, lunge, bob) {
  const fill = [241, 230, 218, 255];
  const x0 = PLAY_WRIST[0] + lunge + ox;
  const y0 = PLAY_WRIST[1] - bob + oy;
  const x1 = x0 + dx;
  const y1 = y0 + dy;
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  if (steps === 0) return;
  for (let s = 0; s <= steps; s += 1) {
    const t = s / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    for (let k = -1; k <= 2; k += 1) set(buf, fw, fh, x, y + k, k === -1 || k === 2 ? OUTLINE : fill);
  }
}

function solidify(buf, w, h, y0) {
  for (let pass = 0; pass < 2; pass += 1) {
    const src = Buffer.from(buf);
    const at = (x, y) => {
      if (x < 0 || y < 0 || x >= w || y >= h) return null;
      const i = (y * w + x) * 4;
      if (src[i + 3] < 128) return null;
      return [src[i], src[i + 1], src[i + 2], src[i + 3]];
    };
    for (let y = y0; y < h - 1; y += 1) {
      for (let x = 1; x < w - 1; x += 1) {
        if (at(x, y)) continue;
        const up = at(x, y - 1);
        const down = at(x, y + 1);
        if (up && down) set(buf, w, h, x, y, up);
      }
    }
  }
  const src = Buffer.from(buf);
  const on = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    return src[(y * w + x) * 4 + 3] >= 128;
  };
  for (let y = y0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (!on(x, y)) continue;
      let n = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          if (on(x + dx, y + dy)) n += 1;
        }
      }
      if (n < 2) {
        const i = (y * w + x) * 4;
        buf[i + 3] = 0;
      }
    }
  }
}

function renderPlay(src, spec) {
  const { data, info } = src;
  const w = info.width;
  const h = info.height;
  const padL = 14;
  const padT = 4;
  const fw = w + padL + 6;
  const fh = h + padT + 3;
  const buf = blank(fw, fh);
  const [dx, dy] = spec.paw;
  const still = dx === 0 && dy === 0 && spec.bob === 0 && spec.lunge === 0 && spec.tail[0] === 0 && spec.tail[1] === 0;
  if (still) {
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const color = get(data, w, x, y);
        if (!opaque(color)) continue;
        set(buf, fw, fh, x + padL, y + padT, color);
      }
    }
    return { buf, w: fw, h: fh, yarn: spec.yarn };
  }
  const paw = extractPred(data, w, h, PLAY_PAW);
  const tail = extractPred(data, w, h, (x, y) => x >= 40 && y <= 16);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const color = get(data, w, x, y);
      if (!opaque(color)) continue;
      if (PLAY_PAW(x, y) && !isGrey(color)) continue;
      if (x >= 40 && y <= 16) continue;
      set(buf, fw, fh, x + padL + spec.lunge, y + padT - spec.bob, color);
    }
  }
  if (dx !== 0 || dy !== 0) bridgePaw(buf, fw, fh, padL, padT, dx, dy, spec.lunge, spec.bob);
  placeExact(
    buf,
    fw,
    fh,
    paw.map((p) => ({ x: p.x + spec.lunge + dx, y: p.y - spec.bob + dy, color: p.color })),
    padL,
    padT,
  );
  const [tx, ty] = spec.tail;
  placeExact(
    buf,
    fw,
    fh,
    tail.map((p) => ({ x: p.x + spec.lunge + tx, y: p.y - spec.bob + ty, color: p.color })),
    padL,
    padT,
  );
  closeGaps(buf, fw, fh);
  solidify(buf, fw, fh, padT + 36);
  return { buf, w: fw, h: fh, yarn: spec.yarn };
}

function cropUnion(frames) {
  let minX = frames[0].w;
  let minY = frames[0].h;
  let maxX = 0;
  let maxY = 0;
  for (const frame of frames) {
    for (let y = 0; y < frame.h; y += 1) {
      for (let x = 0; x < frame.w; x += 1) {
        if (frame.buf[(y * frame.w + x) * 4 + 3] < 128) continue;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  minX = Math.max(0, minX - 1);
  minY = Math.max(0, minY - 1);
  maxX = Math.min(frames[0].w - 1, maxX + 1);
  maxY = Math.min(frames[0].h - 1, maxY + 1);
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  return frames.map((frame) => {
    const buf = blank(w, h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const s = ((minY + y) * frame.w + (minX + x)) * 4;
        const d = (y * w + x) * 4;
        buf[d] = frame.buf[s];
        buf[d + 1] = frame.buf[s + 1];
        buf[d + 2] = frame.buf[s + 2];
        buf[d + 3] = frame.buf[s + 3];
      }
    }
    return { buf, w, h, yarn: frame.yarn ?? 0 };
  });
}

async function sheet(frames, file) {
  const w = frames[0].w;
  const h = frames[0].h;
  const buf = blank(w * frames.length, h);
  frames.forEach((frame, index) => {
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const s = (y * w + x) * 4;
        const d = (y * w * frames.length + index * w + x) * 4;
        buf[d] = frame.buf[s];
        buf[d + 1] = frame.buf[s + 1];
        buf[d + 2] = frame.buf[s + 2];
        buf[d + 3] = frame.buf[s + 3];
      }
    }
  });
  await sharp(buf, { raw: { width: w * frames.length, height: h, channels: 4 } }).png().toFile(file);
  return { w, h, count: frames.length };
}

async function pngOf(frame, scale) {
  return sharp(frame.buf, { raw: { width: frame.w, height: frame.h, channels: 4 } })
    .resize(frame.w * scale, frame.h * scale, { kernel: "nearest" })
    .png()
    .toBuffer();
}

async function contact(groups, file, scale) {
  const gap = 10;
  let width = 0;
  let height = 16;
  const rows = [];
  for (const group of groups) {
    const fw = group.frames[0].w * scale;
    const fh = group.frames[0].h * scale;
    const rowW = group.frames.length * (fw + gap) + gap;
    width = Math.max(width, rowW);
    rows.push({ ...group, fw, fh, y: height });
    height += fh + gap * 2 + 18;
  }
  const composites = [];
  for (const row of rows) {
    for (let i = 0; i < row.frames.length; i += 1) {
      composites.push({
        input: await pngOf(row.frames[i], scale),
        left: gap + i * (row.fw + gap),
        top: row.y,
      });
    }
  }
  await sharp({
    create: { width, height, channels: 4, background: { r: 247, g: 251, b: 255, alpha: 1 } },
  })
    .composite(composites)
    .png()
    .toFile(file);
}

async function withYarn(frame, yarn, scale) {
  const pad = 30;
  const bg = await sharp({
    create: {
      width: (frame.w + pad + 8) * scale,
      height: frame.h * scale,
      channels: 4,
      background: { r: 247, g: 251, b: 255, alpha: 1 },
    },
  })
    .png()
    .toBuffer();
  const cat = await pngOf(frame, scale);
  const kick = [0, 0, 2, 12, 26, 16, 28, 4][frame.yarn] ?? 0;
  const yarnPng = await sharp(yarn.buf, { raw: { width: yarn.w, height: yarn.h, channels: 4 } })
    .resize(yarn.w * scale, yarn.h * scale, { kernel: "nearest" })
    .png()
    .toBuffer();
  const left = Math.max(0, (pad - kick) * scale);
  const top = (frame.h - yarn.h - 1) * scale;
  return sharp(bg)
    .composite([
      { input: yarnPng, left, top: Math.max(0, top) },
      { input: cat, left: (pad + 4) * scale, top: 0 },
    ])
    .png()
    .toBuffer();
}

function groundRow(frame) {
  for (let y = frame.h - 1; y >= 0; y -= 1) {
    for (let x = 0; x < frame.w; x += 1) {
      if (frame.buf[(y * frame.w + x) * 4 + 3] >= 128) return y;
    }
  }
  return -1;
}

async function main() {
  const walkSrc = await loadRaw(`${OUT}/walk.png`);
  const playSrc = await loadRaw(`${OUT}/play.png`);
  const yarnSrc = await loadRaw(`${OUT}/yarn.png`);
  const walkFrames = cropUnion(WALK.map((spec) => renderWalk(walkSrc, spec)));
  const playFrames = cropUnion(PLAY.map((spec) => renderPlay(playSrc, spec)));
  const grounds = walkFrames.map(groundRow);
  if (new Set(grounds).size !== 1) {
    throw new Error(`walk baseline drifted: ${grounds.join(",")}`);
  }
  const playGrounds = playFrames.map(groundRow);
  const floor = Math.max(...playGrounds);
  const planted = playGrounds.filter((_, i) => PLAY[i].bob === 0 && PLAY[i].paw[1] === 0);
  if (planted.some((row) => row !== floor)) {
    throw new Error(`play baseline drifted: ${playGrounds.join(",")}`);
  }
  const walkMeta = await sheet(walkFrames, `${OUT}/walk-sheet.png`);
  const playMeta = await sheet(playFrames, `${OUT}/play-sheet.png`);
  await contact(
    [
      { frames: walkFrames },
      { frames: playFrames },
    ],
    "/tmp/gait/cat-gait-contact.png",
    5,
  );
  await contact([{ frames: walkFrames }], "/tmp/gait/walk-contact.png", 5);
  await contact([{ frames: playFrames }], "/tmp/gait/play-contact.png", 5);
  for (let i = 0; i < walkFrames.length; i += 1) {
    await sharp(await pngOf(walkFrames[i], 6)).toFile(`/tmp/gait/walk-${i}.png`);
  }
  for (let i = 0; i < playFrames.length; i += 1) {
    const preview = await withYarn(playFrames[i], { buf: yarnSrc.data, w: yarnSrc.info.width, h: yarnSrc.info.height }, 6);
    await sharp(preview).toFile(`/tmp/gait/play-${i}.png`);
    await sharp(await pngOf(playFrames[i], 6)).toFile(`/tmp/gait/play-cat-${i}.png`);
  }
  console.log({ walk: walkMeta, play: playMeta, grounds, playGrounds, outline: OUTLINE[0] });
}

main();

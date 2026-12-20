// One Image: Santa's Reindeer Caught Napping on the Job
// One original, completely WORDLESS cartoon picture -> /output/entry.png
// (1024x1024 PNG). No lettering anywhere -- this file contains no font,
// and even the sleep cue is bubbles, not letters.
//
// The gag, in one glance: Christmas Eve, moon up, sleigh loaded and
// waiting -- and the reindeer is fast asleep in the snow. It has made
// itself properly comfortable: head pillowed on Santa's gift sack, a
// striped nightcap flopped over one antler, front legs hugging an
// oversized carrot like a body pillow, drool bubble at the corner of
// its smile. The red harness is only half on -- collar and chest strap
// buckled, bells and all, but the belly strap hangs open with its
// buckle dangling in the snow, and the reins sag in a slack loop all
// the way to Santa, who sits in the loaded sleigh facepalming. An
// alarm clock rings itself hoarse in the snow, ignored.
//
// Drawn programmatically (flat vector shapes rasterised with 2x
// supersampling, then PNG-encoded): fully deterministic, Node stdlib
// only (node:fs, node:path, node:zlib), no network, no clock, no
// randomness, no external assets, no embedded image blob.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

type RGB = [number, number, number];

const SIZE = 1024;
const SS = 2;
const S = SIZE * SS;
const buf = new Uint8Array(S * S * 3);

function hex(h: string): RGB {
  return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
}

const INK = hex("#232946");
const SKY_TOP = hex("#141b3d");
const SKY_BOT = hex("#33507e");
const MOON = hex("#ffeec2");
const SNOW = hex("#f4f8ff");
const SNOW_SHADE = hex("#c9dcf5");
const PINE = hex("#173d33");
const PINE_LT = hex("#1f5546");
const DEER = hex("#b07a45");
const DEER_DARK = hex("#8a5a2e");
const DEER_LT = hex("#d29a5f");
const CREAM = hex("#fff1dc");
const ANTLER = hex("#e8d3ac");
const RED = hex("#d62839");
const RED_DARK = hex("#a41623");
const GOLD = hex("#ffc94d");
const PINK = hex("#f49ac1");
const GREEN = hex("#2a9d5c");
const TEAL = hex("#2a9d8f");
const PURPLE = hex("#7b5ea7");
const ORANGE = hex("#f4842c");
const WHITE = hex("#ffffff");
const BROWN = hex("#6b4226");

// --- raster core -----------------------------------------------------------
function paint(
  x0: number, y0: number, x1: number, y1: number,
  color: RGB, alpha: number,
  inside: (x: number, y: number) => boolean,
): void {
  const px0 = Math.max(0, Math.floor(x0 * SS));
  const py0 = Math.max(0, Math.floor(y0 * SS));
  const px1 = Math.min(S - 1, Math.ceil(x1 * SS));
  const py1 = Math.min(S - 1, Math.ceil(y1 * SS));
  for (let py = py0; py <= py1; py++) {
    const y = (py + 0.5) / SS;
    let i = (py * S + px0) * 3;
    for (let px = px0; px <= px1; px++, i += 3) {
      const x = (px + 0.5) / SS;
      if (!inside(x, y)) continue;
      if (alpha >= 1) {
        buf[i] = color[0]; buf[i + 1] = color[1]; buf[i + 2] = color[2];
      } else {
        buf[i] = Math.round(buf[i] * (1 - alpha) + color[0] * alpha);
        buf[i + 1] = Math.round(buf[i + 1] * (1 - alpha) + color[1] * alpha);
        buf[i + 2] = Math.round(buf[i + 2] * (1 - alpha) + color[2] * alpha);
      }
    }
  }
}

function rect(x: number, y: number, w: number, h: number, color: RGB, alpha = 1): void {
  paint(x, y, x + w, y + h, color, alpha, (px, py) => px >= x && px < x + w && py >= y && py < y + h);
}

function rrect(x: number, y: number, w: number, h: number, r: number, color: RGB, alpha = 1): void {
  paint(x, y, x + w, y + h, color, alpha, (px, py) => {
    const qx = Math.max(x + r - px, px - (x + w - r), 0);
    const qy = Math.max(y + r - py, py - (y + h - r), 0);
    return qx * qx + qy * qy <= r * r && px >= x && px < x + w && py >= y && py < y + h;
  });
}

function orrect(x: number, y: number, w: number, h: number, r: number, fill: RGB, o = 6): void {
  rrect(x - o, y - o, w + 2 * o, h + 2 * o, r + o, INK);
  rrect(x, y, w, h, r, fill);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, color: RGB, alpha = 1, rot = 0): void {
  const c = Math.cos(rot), s = Math.sin(rot);
  const ex = Math.sqrt(rx * rx * c * c + ry * ry * s * s);
  const ey = Math.sqrt(rx * rx * s * s + ry * ry * c * c);
  paint(cx - ex, cy - ey, cx + ex, cy + ey, color, alpha, (px, py) => {
    const dx = px - cx, dy = py - cy;
    const u = (dx * c + dy * s) / rx;
    const v = (-dx * s + dy * c) / ry;
    return u * u + v * v <= 1;
  });
}

function oellipse(cx: number, cy: number, rx: number, ry: number, fill: RGB, o = 7, rot = 0): void {
  ellipse(cx, cy, rx + o, ry + o, INK, 1, rot);
  ellipse(cx, cy, rx, ry, fill, 1, rot);
}

function poly(points: Array<[number, number]>, color: RGB, alpha = 1): void {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  paint(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), color, alpha, (px, py) => {
    let inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const [xi, yi] = points[i], [xj, yj] = points[j];
      if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  });
}

function opoly(points: Array<[number, number]>, fill: RGB, o = 6): void {
  poly(points, fill);
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    capsule(a[0], a[1], b[0], b[1], o * 2, INK);
  }
  poly(points, fill);
}

function capsule(x1: number, y1: number, x2: number, y2: number, w: number, color: RGB, alpha = 1): void {
  const r = w / 2;
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  paint(
    Math.min(x1, x2) - r, Math.min(y1, y2) - r,
    Math.max(x1, x2) + r, Math.max(y1, y2) + r,
    color, alpha, (px, py) => {
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
      const ex = px - (x1 + t * dx), ey = py - (y1 + t * dy);
      return ex * ex + ey * ey <= r * r;
    },
  );
}

function ocapsule(x1: number, y1: number, x2: number, y2: number, w: number, fill: RGB, o = 7): void {
  capsule(x1, y1, x2, y2, w + 2 * o, INK);
  capsule(x1, y1, x2, y2, w, fill);
}

// Polyline through points (for sagging reins, antlers, sleigh runners).
function path(pts: Array<[number, number]>, w: number, color: RGB, alpha = 1): void {
  for (let i = 0; i < pts.length - 1; i++) {
    capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, color, alpha);
  }
}

function opath(pts: Array<[number, number]>, w: number, fill: RGB, o = 6): void {
  path(pts, w + 2 * o, INK);
  path(pts, w, fill);
}

function arc(cx: number, cy: number, r: number, w: number, a0: number, a1: number, color: RGB, alpha = 1): void {
  paint(cx - r - w, cy - r - w, cx + r + w, cy + r + w, color, alpha, (px, py) => {
    const dx = px - cx, dy = py - cy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (Math.abs(d - r) > w / 2) return false;
    let a = Math.atan2(dy, dx);
    while (a < a0) a += Math.PI * 2;
    return a <= a1;
  });
}

function lerp(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

function sparkle(cx: number, cy: number, r: number, color: RGB, alpha = 1): void {
  poly([[cx, cy - r], [cx + r * 0.3, cy - r * 0.3], [cx + r, cy], [cx + r * 0.3, cy + r * 0.3],
    [cx, cy + r], [cx - r * 0.3, cy + r * 0.3], [cx - r, cy], [cx - r * 0.3, cy - r * 0.3]], color, alpha);
}

function bell(cx: number, cy: number, r: number): void {
  oellipse(cx, cy, r, r, GOLD, 4);
  ellipse(cx - r * 0.35, cy - r * 0.35, r * 0.3, r * 0.3, WHITE, 0.85);
  capsule(cx - r * 0.55, cy + r * 0.45, cx + r * 0.55, cy + r * 0.45, 5, INK);
  ellipse(cx, cy + r * 0.62, r * 0.18, r * 0.18, INK);
}

function gift(cx: number, cy: number, w: number, h: number, box: RGB, ribbon: RGB, rot = 0): void {
  // Axis-aligned gifts only (rot kept for call-site clarity, unused shapes stay simple).
  void rot;
  orrect(cx - w / 2, cy - h / 2, w, h, 8, box, 6);
  rect(cx - 9, cy - h / 2, 18, h, ribbon);
  rect(cx - w / 2, cy - 9, w, 18, ribbon);
  ellipse(cx - 20, cy - h / 2 - 12, 22, 13, ribbon, 1, -0.5);
  ellipse(cx + 20, cy - h / 2 - 12, 22, 13, ribbon, 1, 0.5);
  ellipse(cx, cy - h / 2 - 10, 11, 11, ribbon);
}

function pine(cx: number, base: number, h: number, color: RGB): void {
  rect(cx - 10, base - 26, 20, 30, BROWN);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.62 - i * 0.16);
    const yb = base - 14 - i * h * 0.27;
    poly([[cx - w / 2, yb], [cx + w / 2, yb], [cx, yb - h * 0.42]], color);
  }
  ellipse(cx, base - h * 0.98, h * 0.09, h * 0.05, SNOW, 0.9);
}

// --- the scene -------------------------------------------------------------
function drawScene(): void {
  // Christmas Eve sky.
  for (let y = 0; y < 760; y += 4) rect(0, y, SIZE, 4, lerp(SKY_TOP, SKY_BOT, y / 760));
  // Stars (fixed positions, deterministic).
  const stars: Array<[number, number, number]> = [
    [70, 90, 9], [180, 60, 7], [330, 110, 8], [470, 70, 7], [600, 130, 9],
    [720, 60, 7], [860, 110, 8], [960, 70, 9], [120, 220, 7], [540, 210, 7],
    [660, 250, 6], [950, 230, 7], [420, 180, 6], [60, 360, 6], [980, 380, 6],
  ];
  for (const [sx, sy, sr] of stars) sparkle(sx, sy, sr, WHITE, 0.9);
  for (const [sx, sy] of [[250, 160], [520, 300], [780, 180], [90, 300], [900, 320]] as Array<[number, number]>) {
    ellipse(sx, sy, 4, 4, WHITE, 0.8);
  }
  // Big warm moon, top-left, with a sleepy crater face (no, just craters).
  ellipse(150, 150, 88, 88, MOON);
  ellipse(118, 122, 17, 15, hex("#f2d894"));
  ellipse(182, 178, 13, 12, hex("#f2d894"));
  ellipse(160, 108, 10, 9, hex("#f2d894"));

  // Distant pines on the horizon.
  pine(52, 742, 210, PINE);
  pine(976, 748, 240, PINE);
  pine(892, 736, 150, PINE_LT);
  pine(118, 730, 130, PINE_LT);

  // Snowy ground: a soft hill the whole team is parked on.
  ellipse(512, 1080, 760, 380, SNOW);
  ellipse(512, 1096, 760, 380, SNOW_SHADE, 0.35);
  ellipse(512, 1072, 740, 372, SNOW);
  // Sparkles in the snow + soft drifts.
  for (const [sx, sy] of [[90, 900], [330, 950], [640, 920], [920, 950], [520, 860]] as Array<[number, number]>) {
    sparkle(sx, sy, 10, SNOW_SHADE, 0.8);
  }
  ellipse(180, 800, 150, 26, SNOW_SHADE, 0.5);
  ellipse(830, 820, 170, 28, SNOW_SHADE, 0.5);

  // =======================================================================
  // THE SLEIGH (right), loaded and waiting. Front points left, toward
  // the reindeer. Drawn before Santa so he sits inside it.
  // =======================================================================
  // Runners: gold, curving up at the front, parked in the snow.
  opath([[648, 716], [700, 756], [820, 766], [952, 756], [986, 712]], 17, GOLD, 6);
  capsule(716, 700, 726, 752, 15, GOLD);
  capsule(918, 700, 928, 752, 15, GOLD);
  // Sleigh body: deep red boat with a high curled back (right).
  opoly(
    [[652, 612], [700, 556], [800, 540], [930, 512], [978, 470], [992, 540],
     [972, 648], [900, 700], [740, 706], [672, 676]],
    RED, 8,
  );
  // Gold trim sweep + side panel.
  path([[676, 640], [760, 676], [900, 668], [962, 612]], 13, GOLD);
  ellipse(828, 622, 66, 34, RED_DARK, 0.55, -0.06);
  sparkle(828, 618, 20, GOLD);
  // Curled prow ornament at the front.
  arc(668, 580, 34, 17, Math.PI * 0.9, Math.PI * 2.15, GOLD);
  bell(700, 548, 17);
  bell(958, 500, 16);

  // Gift pile behind Santa (right end of the sleigh): the load is ready,
  // only the engine is asleep.
  gift(946, 430, 96, 84, TEAL, GOLD);
  gift(902, 366, 78, 66, PURPLE, PINK);
  gift(966, 330, 62, 54, GREEN, RED);
  // Santa's big sack peeking behind the gifts.
  oellipse(982, 500, 42, 56, hex("#8a5a33"), 7, 0.15);
  capsule(956, 462, 1010, 474, 14, hex("#6b4226"));

  // =======================================================================
  // SANTA in the sleigh: facepalming. Reins in one slack hand, the
  // other hand over his face. This is the "caught" reaction.
  // =======================================================================
  // Body (red coat, white trim, black belt with gold buckle).
  oellipse(812, 540, 86, 96, RED, 8);
  rect(800, 452, 24, 176, WHITE);
  rect(728, 566, 168, 34, INK);
  orrect(790, 568, 44, 30, 6, GOLD, 5);
  orrect(802, 576, 20, 14, 3, INK, 0);
  // Arm holding the slack reins, drooping toward the reindeer.
  ocapsule(748, 520, 690, 576, 46, RED, 7);
  oellipse(682, 584, 27, 25, hex("#f2b98a"), 6); // hand
  // Head: rosy face mostly beard.
  oellipse(812, 392, 74, 70, hex("#f2b98a"), 8);
  // Beard: big white cloud under the face.
  oellipse(812, 462, 82, 72, WHITE, 7);
  ellipse(756, 430, 34, 40, WHITE);
  ellipse(868, 430, 34, 40, WHITE);
  ellipse(812, 516, 40, 34, WHITE);
  // Moustache + nose + one visible exasperated eye (the other is palmed).
  ellipse(784, 438, 30, 15, WHITE, 1, 0.35);
  ellipse(840, 438, 30, 15, WHITE, 1, -0.35);
  oellipse(812, 424, 17, 15, hex("#e88f6a"), 4);
  ellipse(764, 414, 20, 13, PINK, 0.65); // cheek
  // Visible eye: half-lidded, looking down at the reindeer.
  oellipse(776, 392, 17, 15, WHITE, 4);
  ellipse(770, 397, 8, 9, INK);
  capsule(756, 380, 796, 376, 11, WHITE); // bushy brow, raised
  capsule(758, 386, 794, 383, 9, hex("#f2b98a")); // heavy lid
  // Facepalm arm: forearm up, hand flat over the right half of his face.
  ocapsule(884, 536, 892, 452, 46, RED, 7);
  for (let i = 0; i < 4; i++) {
    ocapsule(842 + i * 16, 384 - i * 4, 838 + i * 17, 344 - i * 3, 15, hex("#f2b98a"), 4);
  }
  oellipse(862, 404, 36, 44, hex("#f2b98a"), 7, 0.2);
  capsule(838, 386, 842, 424, 7, hex("#d98a5f"));
  capsule(862, 382, 866, 424, 7, hex("#d98a5f"));
  ocapsule(834, 428, 810, 452, 15, hex("#f2b98a"), 4); // thumb
  // Santa hat, flopped, pompom dangling.
  opoly([[744, 356], [760, 286], [842, 262], [906, 300], [884, 356]], RED, 7);
  path([[842, 262], [906, 300], [928, 356]], 34, RED);
  capsule(842, 262, 906, 300, 34, RED);
  oellipse(932, 372, 27, 27, WHITE, 6); // pompom
  orrect(736, 340, 156, 36, 17, WHITE, 6); // hat brim
  // Facepalm fingers redrawn over the brim so the gesture reads.
  for (let i = 0; i < 4; i++) {
    ocapsule(842 + i * 16, 388 - i * 4, 840 + i * 17, 352 - i * 3, 15, hex("#f2b98a"), 4);
  }
  oellipse(862, 410, 35, 42, hex("#f2b98a"), 7, 0.2);
  capsule(846, 392, 850, 428, 7, hex("#d98a5f"));
  capsule(868, 390, 872, 428, 7, hex("#d98a5f"));
  // Boot tapping impatiently over the sleigh edge (motion arcs).
  ocapsule(756, 636, 722, 682, 38, INK, 6);
  oellipse(712, 690, 34, 19, INK, 5, 0.2);
  ellipse(676, 716, 26, 13, SNOW_SHADE, 0.9);
  ellipse(706, 724, 20, 10, SNOW_SHADE, 0.8);

  // =======================================================================
  // SLACK REINS: two sagging loops from Santa's hand down into the snow
  // and up to the reindeer's collar. Nobody is pulling anything.
  // =======================================================================
  path([[682, 584], [612, 668], [520, 700], [438, 656], [392, 584]], 11, RED_DARK);
  path([[682, 596], [606, 700], [506, 736], [424, 688], [388, 606]], 11, hex("#7c1d2e"));
  bell(520, 706, 14); // a rein bell resting in the snow

  // =======================================================================
  // THE REINDEER (left/centre, hero): sprawled asleep on its side,
  // head on the gift sack, hugging a carrot.
  // =======================================================================
  // Tail, flopped over the rump toward the sleigh.
  ocapsule(606, 600, 652, 566, 42, DEER, 7);
  ellipse(656, 562, 24, 22, CREAM);
  // Hind legs folded under, hooves poking out.
  ocapsule(520, 742, 618, 758, 58, DEER_DARK, 7);
  oellipse(632, 760, 34, 24, INK, 6, 0.1); // hoof
  ocapsule(452, 766, 552, 788, 56, DEER, 7);
  oellipse(566, 790, 34, 24, INK, 6, 0.1);
  // Body: one big horizontal loaf of asleep reindeer.
  oellipse(428, 636, 236, 148, DEER, 9, -0.04);
  ellipse(428, 690, 196, 104, DEER_LT, 0.55, -0.04); // belly light
  // Pale spots on the flank (young reindeer, old habits).
  for (const [sx, sy, sr] of [[500, 576, 17], [556, 620, 13], [462, 612, 11], [592, 572, 10]] as Array<[number, number, number]>) {
    ellipse(sx, sy, sr, sr * 0.75, CREAM, 0.75, -0.3);
  }
  // Neck rising to the head, then giving up halfway.
  ocapsule(300, 620, 262, 520, 128, DEER, 8);
  ellipse(282, 576, 58, 74, CREAM, 0.8, 0.3); // throat cream

  // --- the gift sack used as a pillow (under the head) ---
  oellipse(216, 724, 150, 82, hex("#8a5a33"), 8, -0.05);
  ellipse(216, 748, 122, 56, hex("#75502c"), 0.6, -0.05);
  capsule(110, 688, 326, 674, 16, hex("#6b4226")); // sack seam
  // Tied neck of the sack, flopped beside the pillow.
  opoly([[316, 700], [366, 664], [382, 706], [340, 736]], hex("#75502c"), 6);
  capsule(322, 700, 352, 728, 13, GOLD); // rope tie
  gift(104, 648, 62, 52, GREEN, GOLD); // a present poking out by its ear

  // --- head, turned to camera, deeply asleep ---
  // Ears flopped sideways.
  oellipse(118, 470, 52, 30, DEER, 7, 0.7);
  ellipse(122, 472, 32, 17, PINK, 1, 0.7);
  oellipse(388, 458, 52, 30, DEER, 7, -0.7);
  ellipse(384, 460, 32, 17, PINK, 1, -0.7);
  // Antlers: big branching, one with the nightcap on it.
  const antlerL: Array<[number, number]> = [[198, 408], [172, 318], [158, 232], [176, 158]];
  opath(antlerL, 26, ANTLER, 6);
  opath([[178, 330], [118, 296], [92, 248]], 18, ANTLER, 5);
  opath([[164, 262], [112, 232]], 16, ANTLER, 5);
  opath([[160, 210], [212, 176]], 16, ANTLER, 5);
  const antlerR: Array<[number, number]> = [[314, 404], [342, 314], [358, 228], [342, 154]];
  opath(antlerR, 26, ANTLER, 6);
  opath([[338, 326], [400, 292], [428, 244]], 18, ANTLER, 5);
  opath([[352, 258], [406, 228]], 16, ANTLER, 5);
  opath([[356, 206], [306, 172]], 16, ANTLER, 5);
  // A bauble and tinsel snagged on the right antler: it was decorated,
  // then it clocked out.
  capsule(408, 262, 432, 306, 6, GOLD);
  oellipse(436, 326, 21, 21, TEAL, 5);
  ellipse(429, 319, 7, 7, WHITE, 0.85);
  // Head.
  oellipse(254, 516, 138, 126, DEER, 9);
  ellipse(254, 566, 104, 80, DEER_LT, 0.6);
  // Muzzle.
  oellipse(254, 590, 82, 58, CREAM, 6);
  // The famous red nose, glowing softly even off duty.
  ellipse(254, 556, 52, 44, RED, 0.28);
  oellipse(254, 556, 34, 29, RED, 6);
  ellipse(242, 546, 12, 9, WHITE, 0.9, -0.4);
  // Closed eyes: two contented downward arcs, lashes.
  arc(182, 500, 30, 11, Math.PI * 0.15, Math.PI * 0.85, INK);
  arc(326, 500, 30, 11, Math.PI * 0.15, Math.PI * 0.85, INK);
  capsule(156, 512, 142, 524, 8, INK);
  capsule(352, 512, 366, 524, 8, INK);
  // Brows, blissfully level.
  capsule(152, 462, 206, 456, 12, DEER_DARK);
  capsule(302, 456, 356, 462, 12, DEER_DARK);
  // Smile + drool bubble.
  arc(254, 596, 40, 9, Math.PI * 0.2, Math.PI * 0.8, INK);
  ellipse(302, 626, 19, 25, hex("#bfe3ff"), 0.92);
  ellipse(295, 616, 6, 8, WHITE);
  ellipse(150, 556, 30, 19, PINK, 0.6); // blush
  ellipse(358, 556, 30, 19, PINK, 0.6);
  // Sleep bubbles drifting up from the nose (wordless snoring).
  for (const [bx, by, br] of [[318, 440, 12], [352, 392, 17], [398, 332, 24]] as Array<[number, number, number]>) {
    ellipse(bx, by, br, br, hex("#cfe8ff"), 0.55);
    ellipse(bx - br * 0.35, by - br * 0.35, br * 0.3, br * 0.3, WHITE, 0.9);
  }

  // Striped nightcap flopped over the left antler, pompom by its ear.
  opath([[238, 402], [176, 348], [118, 356]], 58, TEAL, 7); // flopped cone
  capsule(196, 340, 188, 388, 16, WHITE); // stripes
  capsule(152, 344, 146, 390, 15, WHITE);
  ocapsule(252, 428, 168, 396, 34, WHITE, 6); // brim across the forehead
  oellipse(104, 362, 25, 25, GOLD, 6); // pompom

  // --- front legs hugging an oversized carrot like a body pillow ---
  // Carrot: big orange cone, green top, bite already taken.
  // Tapered cone: fat end with greens at the left, point trailing right.
  opoly([[312, 752], [478, 776], [648, 856], [476, 864], [340, 828]], ORANGE, 7);
  path([[408, 776], [428, 820]], 10, hex("#d96c1e"));
  path([[500, 798], [516, 836]], 10, hex("#d96c1e"));
  for (const [tx, ty] of [[262, 724], [252, 664], [306, 656]] as Array<[number, number]>) {
    ocapsule(318, 760, tx, ty, 20, GREEN, 5);
  }
  // Legs wrapped over the carrot.
  ocapsule(352, 640, 428, 762, 56, DEER, 7);
  oellipse(436, 772, 32, 25, INK, 6, 0.4); // hoof gripping
  ocapsule(300, 700, 392, 800, 52, DEER_DARK, 7);
  oellipse(402, 806, 30, 23, INK, 6, 0.3);

  // =======================================================================
  // THE HARNESS, HALF ON: collar + chest strap buckled with bells,
  // belly strap hanging open, buckle dangling in the snow.
  // =======================================================================
  // Collar around the neck with bells.
  path([[366, 536], [396, 612], [382, 690]], 40, INK);
  path([[366, 536], [396, 612], [382, 690]], 27, RED);
  bell(402, 616, 21);
  bell(390, 676, 19);
  bell(382, 558, 18);
  // Chest strap over the shoulder, buckled.
  path([[428, 506], [452, 620], [440, 736]], 38, INK);
  path([[428, 506], [452, 620], [440, 736]], 25, RED);
  orrect(428, 600, 46, 38, 8, GOLD, 5); // buckle, done up
  orrect(442, 610, 18, 18, 4, RED_DARK, 0);
  bell(452, 700, 18);
  // Back strap running along the spine toward the sleigh... and stopping.
  path([[452, 512], [560, 528], [636, 566]], 24, RED_DARK);
  // The unbuckled belly strap: hangs from the spine strap, swings free,
  // gold buckle + loose end trailing in the snow. Half on, exactly.
  path([[566, 534], [600, 644], [592, 742]], 42, INK);
  path([[566, 534], [600, 644], [592, 742]], 29, hex("#e63950"));
  orrect(556, 734, 68, 54, 11, GOLD, 7); // dangling buckle, nose-sized
  orrect(576, 748, 28, 26, 5, SNOW, 0);
  path([[592, 788], [652, 822], [724, 826]], 24, hex("#e63950")); // loose end points at the sleigh
  for (let i = 0; i < 3; i++) ellipse(660 + i * 26, 824 + i, 6, 6, INK); // strap holes
  bell(600, 648, 17);

  // Slack reins again, in front: a bright sagging loop from the collar,
  // dipping into the snow, up to Santa's drooping hand. Drawn last among
  // the harness pieces so the slack actually reads.
  const rein: Array<[number, number]> = [[396, 612], [452, 684], [522, 728], [592, 736], [648, 682], [682, 600]];
  path(rein, 13, INK);
  path(rein, 8, hex("#e63950"));
  bell(566, 742, 15); // rein bell resting in the snow

  // Foreground snow details so the bottom of the frame is not empty:
  // hoofprints that wander in and stop, a dropped candy cane, gifts.
  for (const [hx, hy, hr] of [[250, 902, 0.4], [330, 876, 0.3], [414, 902, 0.4], [498, 876, 0.3]] as Array<[number, number, number]>) {
    ellipse(hx, hy, 22, 14, SNOW_SHADE, 0.9, hr);
    ellipse(hx + 26, hy + 10, 19, 12, SNOW_SHADE, 0.9, hr);
  }
  gift(884, 896, 92, 76, RED, GOLD);
  // Candy cane stuck in the snow, forgotten.
  path([[668, 952], [668, 884], [692, 862], [716, 880]], 24, INK);
  path([[668, 952], [668, 884], [692, 862], [716, 880]], 16, WHITE);
  capsule(656, 922, 680, 910, 11, RED);
  capsule(656, 892, 680, 880, 11, RED);
  capsule(688, 862, 700, 884, 11, RED);

  // =======================================================================
  // The ignored alarm clock, ringing in the snow by the sack pillow.
  // No numerals -- tick dots and hands only.
  // =======================================================================
  arc(96, 856, 66, 8, Math.PI * 1.05, Math.PI * 1.6, GOLD);
  arc(96, 856, 84, 8, Math.PI * 1.1, Math.PI * 1.55, GOLD, 0.65);
  arc(96, 856, 66, 8, Math.PI * 1.4, Math.PI * 1.95, GOLD);
  capsule(64, 824, 40, 786, 13, INK); // legs
  capsule(128, 824, 152, 786, 13, INK);
  oellipse(48, 780, 30, 20, GOLD, 6, -0.5); // bells
  oellipse(144, 780, 30, 20, GOLD, 6, 0.5);
  capsule(96, 792, 96, 762, 11, INK); // hammer
  ellipse(96, 756, 12, 12, RED);
  oellipse(96, 856, 62, 62, RED, 8);
  oellipse(96, 856, 48, 48, CREAM, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ellipse(96 + 38 * Math.cos(a), 856 + 38 * Math.sin(a), 4, 4, INK);
  }
  capsule(96, 856, 96, 822, 10, INK); // hour hand straight up: time to go
  capsule(96, 856, 124, 868, 8, INK);
  ellipse(96, 856, 8, 8, RED);

  // A few falling snowflakes, soft and sparse.
  for (const [fx, fy, fr] of [[470, 300, 8], [610, 420, 7], [250, 250, 7], [880, 250, 8], [60, 560, 7], [700, 330, 6]] as Array<[number, number, number]>) {
    sparkle(fx, fy, fr, WHITE, 0.75);
  }
}

// --- PNG encoding (deterministic, Node stdlib only) ------------------------
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(): Buffer {
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 3));
  let o = 0;
  for (let y = 0; y < SIZE; y++) {
    raw[o++] = 0;
    for (let x = 0; x < SIZE; x++) {
      for (let ch = 0; ch < 3; ch++) {
        let sum = 0;
        for (let dy = 0; dy < SS; dy++) {
          for (let dx = 0; dx < SS; dx++) {
            sum += buf[((y * SS + dy) * S + (x * SS + dx)) * 3 + ch];
          }
        }
        raw[o++] = Math.round(sum / (SS * SS));
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function selfCheck(bytes: Buffer): void {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== sig[i]) throw new Error("gate: not a PNG (bad signature)");
  }
  if (bytes.length > 1_048_576) throw new Error(`gate: ${bytes.length} bytes exceeds 1 MiB`);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== 1024 || height !== 1024) {
    throw new Error(`gate: image is ${width}x${height}, need 1024x1024`);
  }
}

drawScene();
const bytes = encodePng();
selfCheck(bytes);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), bytes);
console.log(`wrote ${bytes.length} bytes (1024x1024 PNG) to ${join(outDir, "entry.png")}`);

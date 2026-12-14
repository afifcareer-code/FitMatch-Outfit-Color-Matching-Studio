import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const W = 896;
const H = 1200;

const ROOT = process.cwd();
const SRC_IMG = (name) => path.join(ROOT, 'src/assets/images', name);
const OUT_DIR = path.join(ROOT, 'public/assets');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function loadRgba(filePath) {
  return execFileSync('convert', [filePath, '-depth', '8', 'rgba:-'], {
    maxBuffer: 20 * 1024 * 1024,
  });
}

function shiftRgbaX(buf, dx) {
  if (dx === 0) return buf;
  const out = Buffer.alloc(buf.length);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sx = Math.max(0, Math.min(W - 1, x - dx));
      const dst = (y * W + x) * 4;
      const src = (y * W + sx) * 4;
      out[dst] = buf[src];
      out[dst + 1] = buf[src + 1];
      out[dst + 2] = buf[src + 2];
      out[dst + 3] = buf[src + 3];
    }
  }
  return out;
}

function saveRgbaAsPng(rgbaBuf, outPath) {
  ensureDir(path.dirname(outPath));
  execFileSync(
    'convert',
    ['-depth', '8', '-size', `${W}x${H}`, 'rgba:-', '-strip', outPath],
    { input: rgbaBuf, maxBuffer: 20 * 1024 * 1024 },
  );
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const PALETTE = {
  white: '#F4F4F1',
  'off-white': '#F0ECE3',
  cream: '#EDE6D6',
  beige: '#D4C2A8',
  grey: '#8D9196',
  silver: '#C2C6CC',
  charcoal: '#3A3D42',
  black: '#1D1E20',
  'light-blue': '#9FC0DC',
  navy: '#1D2D48',
  'royal-blue': '#264FA3',
  olive: '#586240',
  sage: '#899E85',
  'forest-green': '#224231',
  tan: '#C89B6E',
  khaki: '#B6A37A',
  camel: '#BF9667',
  brown: '#774829',
  'dark-brown': '#3F2719',
  burgundy: '#611F2A',
  maroon: '#4B151D',
};

function isWarmSkin(r, g, b) {
  return r > 85 && r > g && g >= b && (r - b) >= 26 && (r - g) >= 10;
}

function isDarkHair(r, g, b) {
  return r < 80 && g < 80 && b < 80 && Math.abs(r - b) < 16;
}

function buildQuadraticBgModel(buf) {
  const xs = [67, 179, 717, 829];
  const us = xs.map((x) => (x - 448) / 448);
  const coeffs = new Float32Array(H * 9);

  for (let y = 0; y < H; y++) {
    for (let ch = 0; ch < 3; ch++) {
      const vals = xs.map((sx) => {
        let s = 0;
        for (let dx = -7; dx <= 7; dx++) {
          s += buf[(y * W + (sx + dx)) * 4 + ch];
        }
        return s / 15;
      });
      const even1 = (vals[0] + vals[3]) / 2;
      const even2 = (vals[1] + vals[2]) / 2;
      const u1sq = us[0] * us[0];
      const u2sq = us[1] * us[1];
      const c2 = (even1 - even2) / (u1sq - u2sq);
      const c0 = even2 - c2 * u2sq;
      const c1 =
        ((vals[3] - vals[0]) / (2 * Math.abs(us[0])) +
          (vals[2] - vals[1]) / (2 * Math.abs(us[1]))) /
        2;

      const base = y * 9 + ch * 3;
      coeffs[base] = c0;
      coeffs[base + 1] = c1;
      coeffs[base + 2] = c2;
    }
  }

  return (x, y) => {
    const u = (x - 448) / 448;
    const u2 = u * u;
    const base = y * 9;
    return [
      coeffs[base] + coeffs[base + 1] * u + coeffs[base + 2] * u2,
      coeffs[base + 3] + coeffs[base + 4] * u + coeffs[base + 5] * u2,
      coeffs[base + 6] + coeffs[base + 7] * u + coeffs[base + 8] * u2,
    ];
  };
}

function refineAlphaMask(alpha, x0, y0, x1, y1, passes = 2) {
  let cur = new Uint8Array(alpha);
  for (let p = 0; p < passes; p++) {
    const next = new Uint8Array(cur);
    for (let y = Math.max(1, y0); y < Math.min(H - 1, y1); y++) {
      for (let x = Math.max(1, x0); x < Math.min(W - 1, x1); x++) {
        const idx = y * W + x;
        let onCount = 0;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (cur[(y + dy) * W + (x + dx)] > 127) onCount++;
          }
        }
        if (cur[idx] > 127 && onCount <= 2) next[idx] = 0;
        else if (cur[idx] <= 127 && onCount >= 6) next[idx] = 255;
      }
    }
    cur = next;
  }

  const out = new Uint8Array(cur);
  for (let y = Math.max(1, y0); y < Math.min(H - 1, y1); y++) {
    for (let x = Math.max(1, x0); x < Math.min(W - 1, x1); x++) {
      const idx = y * W + x;
      if (cur[idx] === 255) {
        let zeros = 0;
        if (cur[idx - 1] === 0) zeros++;
        if (cur[idx + 1] === 0) zeros++;
        if (cur[idx - W] === 0) zeros++;
        if (cur[idx + W] === 0) zeros++;
        if (zeros >= 2) out[idx] = 175;
        else if (zeros === 1) out[idx] = 225;
      }
    }
  }
  return out;
}

function keepLargeComponents(alpha, x0, y0, x1, y1, minPixels = 200) {
  const visited = new Uint8Array(W * H);
  const out = new Uint8Array(alpha);
  const queue = [];

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const start = y * W + x;
      if (out[start] < 128 || visited[start]) continue;

      const comp = [];
      let head = 0;
      queue.length = 0;
      queue.push(start);
      visited[start] = 1;

      while (head < queue.length) {
        const cur = queue[head++];
        comp.push(cur);
        const cx = cur % W;
        const cy = (cur / W) | 0;
        const nbs = [
          cx > x0 ? cur - 1 : -1,
          cx < x1 - 1 ? cur + 1 : -1,
          cy > y0 ? cur - W : -1,
          cy < y1 - 1 ? cur + W : -1,
        ];
        for (const nb of nbs) {
          if (nb !== -1 && !visited[nb] && out[nb] >= 128) {
            visited[nb] = 1;
            queue.push(nb);
          }
        }
      }

      if (comp.length < minPixels) {
        for (const idx of comp) out[idx] = 0;
      }
    }
  }
  return out;
}

/**
 * Builds an anatomical body silhouette mask from base_mannequin_body
 * (warm skin + warm beige base garments vs neutral studio gray background).
 */
function buildBaseBodyMask(baseBuf) {
  const getBaseBg = buildQuadraticBgModel(baseBuf);
  const raw = new Uint8Array(W * H);
  const rawFeet = new Uint8Array(W * H);
  for (let y = 60; y < 1175; y++) {
    for (let x = 280; x < 620; x++) {
      const i = (y * W + x) * 4;
      const r = baseBuf[i], g = baseBuf[i + 1], b = baseBuf[i + 2];
      const [bgr, bgg, bgb] = getBaseBg(x, y);
      const bgDist = Math.abs(r - bgr) + Math.abs(g - bgg) + Math.abs(b - bgb);
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);

      // Below ankles (y >= 980), ONLY protect warm skin (toes/ankles), never gray floor shadows!
      if (y >= 980) {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if ((chroma > 14 && isWarmSkin(r, g, b)) || (y >= 1110 && y <= 1138 && chroma > 9 && r > g && r > b && lum < 188)) {
          raw[y * W + x] = 255;
          rawFeet[y * W + x] = 1;
        }
      } else if (chroma > 14 || bgDist > 26) {
        raw[y * W + x] = 255;
      }
    }
  }
  // Erode by 2px so garment edges slightly outside body still get crisp studio cutout
  const eroded = new Uint8Array(W * H);
  for (let y = 64; y < 1170; y++) {
    for (let x = 284; x < 616; x++) {
      let allOn = true;
      for (let dy = -2; dy <= 2 && allOn; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (raw[(y + dy) * W + (x + dx)] === 0) {
            allOn = false;
            break;
          }
        }
      }
      if (allOn) eroded[y * W + x] = 1;
    }
  }
  // Keep 1px dilated rawFeet so shoe soles completely cover bare toes without peeking!
  const footCover = new Uint8Array(W * H);
  for (let y = 1055; y < 1150; y++) {
    for (let x = 345; x < 555; x++) {
      let hit = false;
      for (let dy = -1; dy <= 2 && !hit; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (rawFeet[(y + dy) * W + (x + dx)]) { hit = true; break; }
        }
      }
      if (hit) footCover[y * W + x] = 1;
    }
  }
  eroded.footCover = footCover;
  return eroded;
}

/**
 * Extracts garment mask using strict outer cyclorama subtraction + eroded baseBodyMask protection.
 */
function extractGarmentMask(plateBuf, baseBuf, baseBodyMask, box, opts = {}) {
  const {
    bgThresh = 16,
    baseFloorThresh = 26,
    useBaseBodyProtection = true,
    excludeMatchedSkin = true,
    excludeSkinZoneFn = null,
    excludeHair = false,
    extraBgSeeds = [],
    minComponentSize = 350,
    customRejectFn = null,
  } = opts;

  const getPlateBg = buildQuadraticBgModel(plateBuf);
  const { x0, y0, x1, y1 } = box;

  const isBgLike = new Uint8Array(W * H);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = y * W + x;
      if (useBaseBodyProtection && baseBodyMask[idx]) continue;

      const i = idx * 4;
      const r = plateBuf[i], g = plateBuf[i + 1], b = plateBuf[i + 2];
      const br = baseBuf[i], bg = baseBuf[i + 1], bb = baseBuf[i + 2];

      const [bgr, bgg, bgb] = getPlateBg(x, y);
      const bgDist = Math.abs(r - bgr) + Math.abs(g - bgg) + Math.abs(b - bgb);
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);

      const baseDist = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
      const baseChroma = Math.max(br, bg, bb) - Math.min(br, bg, bb);

      if ((bgDist <= bgThresh && chroma <= 12) || (baseDist <= baseFloorThresh && chroma <= 12 && baseChroma <= 12)) {
        isBgLike[idx] = 1;
      }
    }
  }

  const confirmedBg = new Uint8Array(W * H);
  const queue = [];
  const pushBg = (x, y) => {
    if (x < x0 || x >= x1 || y < y0 || y >= y1) return;
    const idx = y * W + x;
    if (confirmedBg[idx] || !isBgLike[idx]) return;
    confirmedBg[idx] = 1;
    queue.push(idx);
  };

  for (let x = x0; x < x1; x++) {
    pushBg(x, y0);
    pushBg(x, y1 - 1);
  }
  for (let y = y0; y < y1; y++) {
    pushBg(x0, y);
    pushBg(x1 - 1, y);
  }
  for (const [sx, sy] of extraBgSeeds) {
    if (sx >= x0 && sx < x1 && sy >= y0 && sy < y1) {
      isBgLike[sy * W + sx] = 1;
      pushBg(sx, sy);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const cx = cur % W;
    const cy = (cur / W) | 0;
    pushBg(cx - 1, cy);
    pushBg(cx + 1, cy);
    pushBg(cx, cy - 1);
    pushBg(cx, cy + 1);
  }

  const alpha = new Uint8Array(W * H);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const idx = y * W + x;
      if (confirmedBg[idx]) continue;

      const i = idx * 4;
      const r = plateBuf[i], g = plateBuf[i + 1], b = plateBuf[i + 2];
      const br = baseBuf[i], bg = baseBuf[i + 1], bb = baseBuf[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (excludeMatchedSkin && lum < 208 && isWarmSkin(r, g, b) && isWarmSkin(br, bg, bb)) {
        const skinDiff = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
        if (skinDiff < 68) continue;
      }
      if (excludeSkinZoneFn && excludeSkinZoneFn(x, y, r, g, b)) continue;
      if (excludeHair && isDarkHair(r, g, b)) continue;
      if (customRejectFn && customRejectFn(x, y, r, g, b, getPlateBg)) continue;

      alpha[idx] = 255;
    }
  }

  const cleaned = keepLargeComponents(alpha, x0, y0, x1, y1, minComponentSize);
  return refineAlphaMask(cleaned, x0, y0, x1, y1, 2);
}

function recolorLayer(masterRgba, targetHex, opts = {}) {
  const { preservePixelFn = null, meanLumOverride = null } = opts;
  const [tr, tg, tb] = hexToRgb(targetHex);

  let lumSum = 0;
  let lumCount = 0;
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (masterRgba[i + 3] < 200) continue;
    const r = masterRgba[i], g = masterRgba[i + 1], b = masterRgba[i + 2];
    const x = p % W, y = (p / W) | 0;
    if (preservePixelFn && preservePixelFn(r, g, b, x, y)) continue;
    lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
    lumCount++;
  }
  const meanLum = meanLumOverride || (lumCount > 0 ? lumSum / lumCount : 200);
  const targetLum = 0.299 * tr + 0.587 * tg + 0.114 * tb;
  const isVeryDark = targetLum < 55;
  const isVeryLight = targetLum > 220;

  const out = Buffer.from(masterRgba);
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (out[i + 3] === 0) continue;

    const r = out[i], g = out[i + 1], b = out[i + 2];
    const x = p % W, y = (p / W) | 0;
    if (preservePixelFn && preservePixelFn(r, g, b, x, y)) continue;

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    let ratio = lum / Math.max(40, meanLum);
    if (isVeryDark) {
      ratio = 0.72 + (ratio - 1) * 0.85;
    } else if (isVeryLight) {
      ratio = 0.9 + (ratio - 1) * 0.38;
    } else {
      ratio = 0.84 + (ratio - 1) * 0.72;
    }
    ratio = Math.max(0.35, Math.min(1.22, ratio));
    const spec = isVeryDark ? Math.max(0, (lum - meanLum) * 0.12) : 0;

    out[i] = Math.max(0, Math.min(255, Math.round(tr * ratio + spec)));
    out[i + 1] = Math.max(0, Math.min(255, Math.round(tg * ratio + spec)));
    out[i + 2] = Math.max(0, Math.min(255, Math.round(tb * ratio + spec)));
  }
  return out;
}

function buildRgbaLayer(plateBuf, alphaMask) {
  const out = Buffer.alloc(W * H * 4);
  for (let p = 0; p < W * H; p++) {
    const a = alphaMask[p];
    if (a === 0) continue;
    const i = p * 4;
    out[i] = plateBuf[i];
    out[i + 1] = plateBuf[i + 1];
    out[i + 2] = plateBuf[i + 2];
    out[i + 3] = a;
  }
  return out;
}

async function main() {
  console.log('Loading studio plates...');
  const baseBuf = loadRgba(SRC_IMG('base_mannequin_body_1796870432985.jpg'));
  const officeBuf = loadRgba(SRC_IMG('plate_office_tailored_1796870432295.jpg'));
  const smartBuf = loadRgba(SRC_IMG('plate_smart_jacket_jeans_1796870433278.jpg'));
  const casualBuf = loadRgba(SRC_IMG('plate_casual_cap_shorts_1796870434055.jpg'));
  const weekendBuf = loadRgba(SRC_IMG('plate_weekend_overshirt_beanie_1796870434070.jpg'));
  const poloBuf = loadRgba(SRC_IMG('plate_polo_knit_1796870436714.jpg'));

  const baseBodyMask = buildBaseBodyMask(baseBuf);
  const footCover = baseBodyMask.footCover;
  saveRgbaAsPng(baseBuf, path.join(OUT_DIR, 'model/base-model.png'));

  function exportColorVariants(area, type, masterRgba, colorIds, recolorOpts = {}) {
    for (const cid of colorIds) {
      const hex = PALETTE[cid];
      if (!hex) continue;
      saveRgbaAsPng(recolorLayer(masterRgba, hex, recolorOpts), path.join(OUT_DIR, `${area}/${type}/${cid}.png`));
    }
    console.log(`Exported ${area}/${type} (${colorIds.length} colors)`);
  }

  // HEAD: Baseball Cap
  const capMask = extractGarmentMask(casualBuf, baseBuf, baseBodyMask, {
    x0: 382, y0: 66, x1: 516, y1: 140,
  }, {
    bgThresh: 18,
    useBaseBodyProtection: false,
    excludeMatchedSkin: true,
    excludeSkinZoneFn: (_x, y, r, g, b) => y > 116 && isWarmSkin(r, g, b),
    excludeHair: false,
    customRejectFn: (x, y, r, g, b) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (y > 128 && lum < 118) return true;
      if (y > 108 && (x < 395 || x > 504) && lum < 130) return true;
      return false;
    },
    minComponentSize: 500,
  });
  exportColorVariants('head', 'cap', buildRgbaLayer(casualBuf, capMask), ['black', 'navy', 'beige', 'olive', 'white', 'off-white', 'charcoal', 'grey', 'tan']);

  // HEAD: Ribbed Beanie
  const beanieMask = extractGarmentMask(weekendBuf, baseBuf, baseBodyMask, {
    x0: 380, y0: 62, x1: 518, y1: 138,
  }, {
    bgThresh: 15,
    useBaseBodyProtection: false,
    excludeMatchedSkin: true,
    excludeSkinZoneFn: (_x, y, r, g, b) => y > 115 && isWarmSkin(r, g, b),
    excludeHair: false,
    customRejectFn: (x, y, r, g, b) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (y > 124 && lum < 115) return true;
      if (y > 108 && (x < 392 || x > 506) && lum < 115) return true;
      return false;
    },
    minComponentSize: 500,
  });
  exportColorVariants('head', 'beanie', buildRgbaLayer(weekendBuf, beanieMask), ['charcoal', 'black', 'camel', 'olive', 'navy', 'grey', 'sage', 'burgundy']);

  // TOP: Basic T-Shirt
  const tshirtMask = extractGarmentMask(casualBuf, baseBuf, baseBodyMask, {
    x0: 275, y0: 222, x1: 620, y1: 615,
  }, {
    bgThresh: 16,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[332, 460], [562, 460]],
    customRejectFn: (x, y) => y > 396 && (x < 358 || x > 538),
    minComponentSize: 1500,
  });
  exportColorVariants('top', 'tshirt', buildRgbaLayer(casualBuf, tshirtMask), ['white', 'off-white', 'cream', 'beige', 'grey', 'charcoal', 'black', 'light-blue', 'navy', 'royal-blue', 'olive', 'sage', 'forest-green', 'burgundy', 'maroon']);

  // TOP: Knit Polo
  const poloMask = extractGarmentMask(poloBuf, baseBuf, baseBodyMask, {
    x0: 275, y0: 220, x1: 620, y1: 615,
  }, {
    bgThresh: 16,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[332, 460], [562, 460]],
    customRejectFn: (x, y) => y > 396 && (x < 358 || x > 538),
    minComponentSize: 1500,
  });
  exportColorVariants('top', 'polo', buildRgbaLayer(poloBuf, poloMask), ['white', 'off-white', 'cream', 'navy', 'royal-blue', 'black', 'olive', 'sage', 'forest-green', 'burgundy', 'maroon']);

  // TOP: Oxford Dress Shirt
  const shirtMask = extractGarmentMask(officeBuf, baseBuf, baseBodyMask, {
    x0: 275, y0: 214, x1: 620, y1: 594,
  }, {
    bgThresh: 14,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[335, 450], [560, 450]],
    customRejectFn: (x, y, r, g, b) => {
      if (y > 516 && x >= 352 && x <= 544) return true;
      if (y > 558 && x > 535 && (0.299 * r + 0.587 * g + 0.114 * b) < 175) return true;
      return false;
    },
    minComponentSize: 900,
  });
  exportColorVariants('top', 'shirt', buildRgbaLayer(officeBuf, shirtMask), ['white', 'off-white', 'cream', 'beige', 'grey', 'charcoal', 'light-blue', 'navy', 'sage']);

  // TOP: Utility Overshirt
  const overshirtMask = extractGarmentMask(weekendBuf, baseBuf, baseBodyMask, {
    x0: 275, y0: 212, x1: 620, y1: 630,
  }, {
    bgThresh: 15,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[335, 450], [560, 450]],
    minComponentSize: 1500,
  });
  const overshirtMaster = buildRgbaLayer(weekendBuf, overshirtMask);
  for (let y = 225; y < 515; y++) {
    for (let x = 325; x < 575; x++) {
      const idx = y * W + x;
      if (overshirtMask[idx] === 0) continue;
      const i = idx * 4;
      const r = overshirtMaster[i], g = overshirtMaster[i + 1], b = overshirtMaster[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const isStrapZone = (x >= 342 && x <= 398) || (x >= 502 && x <= 558);
      if (isStrapZone && lum < 195 && (r - b) < 14) {
        const sampleX = x < 450 ? x + 32 : x - 32;
        const si = (y * W + sampleX) * 4;
        if (overshirtMask[y * W + sampleX] > 0 && overshirtMaster[si] > 192) {
          overshirtMaster[i] = overshirtMaster[si];
          overshirtMaster[i + 1] = overshirtMaster[si + 1];
          overshirtMaster[i + 2] = overshirtMaster[si + 2];
        }
      }
    }
  }
  exportColorVariants('top', 'overshirt', overshirtMaster, ['olive', 'sage', 'forest-green', 'navy', 'camel', 'tan', 'charcoal', 'khaki', 'brown', 'cream']);

  // TOP: Structured Blazer Jacket (clip cuffs cleanly above hands at y=588, tight white V-tee)
  const jacketMask = extractGarmentMask(smartBuf, baseBuf, baseBodyMask, {
    x0: 275, y0: 212, x1: 620, y1: 644,
  }, {
    bgThresh: 16,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[338, 450], [558, 450]],
    customRejectFn: (x, y) => {
      // Blazer sleeves end around y=588; clip hands/fingers/watch cleanly
      if (y > 588 && (x < 350 || x > 540)) return true;
      // Clip open bottom center jeans triangle so trousers show cleanly underneath
      if (y > 596 && x >= 412 && x <= 482) return true;
      return false;
    },
    minComponentSize: 1500,
  });
  exportColorVariants('top', 'jacket', buildRgbaLayer(smartBuf, jacketMask), ['navy', 'charcoal', 'black', 'dark-brown', 'grey', 'olive', 'burgundy'], {
    preservePixelFn: (r, g, b, x, y) => {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const upperLeftBound = Math.round(418 + Math.max(0, y - 285) * 0.23);
      const upperRightBound = Math.round(466 - Math.max(0, y - 305) * 0.22);
      const inUpperV = y >= 242 && y <= 405 && x >= upperLeftBound && x <= upperRightBound;
      const inLowerV = y >= 518 && y <= 596 && x >= 428 && x <= 462;
      return (inUpperV || inLowerV) && lum > 176 && chroma < 16;
    },
  });

  // Shared trouser bounds (taper waistband inside shirt hem y<608, full hips y>=608)
  const rejectTrouserGaps = (x, y, r, g, b, getPlateBg, taperWaist = true) => {
    if (taperWaist && y < 608 && (x < 364 || x > 534)) return true;
    if (y < 642 && (x < 354 || x > 544)) return true;
    // Exclude bare fingers/hands outside trouser thigh contour (y > 590)
    if (y > 602 && y < 675 && (x < 355 || x > 542)) return true;
    // Clear neutral studio floor / floor cast shadow between ankles (y >= 975)
    if (y >= 975 && x >= 412 && x <= 484) {
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const [bgr, bgg, bgb] = getPlateBg(x, y);
      const bgDist = Math.abs(r - bgr) + Math.abs(g - bgg) + Math.abs(b - bgb);
      if (chroma <= 13 && (bgDist <= 75 || lum > 130)) return true;
    }
    return false;
  };

  // BOTTOM: Formal Trousers
  const formalPantsMask = extractGarmentMask(officeBuf, baseBuf, baseBodyMask, {
    x0: 348, y0: 514, x1: 552, y1: 1072,
  }, {
    bgThresh: 15,
    baseFloorThresh: 26,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[448, 720], [448, 840], [448, 960], [448, 1040]],
    customRejectFn: (x, y, r, g, b, getPlateBg) => {
      if (rejectTrouserGaps(x, y, r, g, b, getPlateBg, false)) return true;
      if (x < 366 && y > 610 && (r - b) > 10) return true;
      if (x < 354 && y > 540) return true;
      return false;
    },
    minComponentSize: 1500,
  });
  exportColorVariants('bottom', 'formal-pants', buildRgbaLayer(officeBuf, formalPantsMask), ['navy', 'charcoal', 'black', 'grey', 'beige', 'khaki', 'dark-brown', 'brown']);

  // BOTTOM: Tailored Chinos
  const chinoMask = extractGarmentMask(weekendBuf, baseBuf, baseBodyMask, {
    x0: 348, y0: 528, x1: 552, y1: 1072,
  }, {
    bgThresh: 18,
    baseFloorThresh: 26,
    useBaseBodyProtection: true,
    excludeMatchedSkin: false,
    extraBgSeeds: [[448, 720], [448, 840], [448, 960], [448, 1040]],
    customRejectFn: (x, y, r, g, b, getPlateBg) => rejectTrouserGaps(x, y, r, g, b, getPlateBg, true),
    minComponentSize: 1500,
  });
  exportColorVariants('bottom', 'chino', buildRgbaLayer(weekendBuf, chinoMask), ['beige', 'khaki', 'tan', 'navy', 'charcoal', 'olive', 'sage', 'forest-green', 'cream', 'black', 'grey', 'brown']);

  // BOTTOM: Selvedge Jeans
  const jeansMask = extractGarmentMask(smartBuf, baseBuf, baseBodyMask, {
    x0: 348, y0: 528, x1: 552, y1: 1072,
  }, {
    bgThresh: 18,
    baseFloorThresh: 26,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[448, 720], [448, 840], [448, 960], [448, 1040]],
    customRejectFn: (x, y, r, g, b, getPlateBg) => rejectTrouserGaps(x, y, r, g, b, getPlateBg, true),
    minComponentSize: 1500,
  });
  exportColorVariants('bottom', 'jeans', buildRgbaLayer(smartBuf, jeansMask), ['navy', 'black', 'charcoal', 'grey', 'light-blue', 'off-white']);

  // BOTTOM: Chino Shorts (excludeMatchedSkin=false so khaki fabric never creates crotch/hip holes!)
  const shortsMask = extractGarmentMask(casualBuf, baseBuf, baseBodyMask, {
    x0: 348, y0: 528, x1: 552, y1: 774,
  }, {
    bgThresh: 18,
    baseFloorThresh: 26,
    useBaseBodyProtection: true,
    excludeMatchedSkin: false,
    extraBgSeeds: [[448, 755]],
    customRejectFn: (x, y) => {
      if (y < 608 && (x < 364 || x > 534)) return true;
      if (y >= 608 && (x < 354 || x > 544)) return true;
      return false;
    },
    minComponentSize: 1200,
  });
  exportColorVariants('bottom', 'shorts', buildRgbaLayer(casualBuf, shortsMask), ['beige', 'khaki', 'tan', 'navy', 'olive', 'sage', 'grey', 'charcoal', 'black']);

  // Extends shoe outsole 1-4px vertically over any bare footCover toes so skin never peeks under shoe rims
  const extendShoeOverToes = (shoeRgba) => {
    const out = Buffer.from(shoeRgba);
    for (let y = 1110; y < 1142; y++) {
      for (let x = 348; x < 550; x++) {
        const idx = y * W + x;
        if (!footCover[idx] || out[idx * 4 + 3] >= 220) continue;
        for (let dy = 1; dy <= 5; dy++) {
          const sy = y - dy;
          const si = (sy * W + x) * 4;
          if (shoeRgba[si + 3] >= 220) {
            out[idx * 4] = shoeRgba[si];
            out[idx * 4 + 1] = shoeRgba[si + 1];
            out[idx * 4 + 2] = shoeRgba[si + 2];
            out[idx * 4 + 3] = 255;
            break;
          }
        }
      }
    }
    return out;
  };

  // Shared shoe floor-shadow rejection (protects full footCover down to bottom toe rim!)
  const rejectShoeFloorShadow = (x, y, r, g, b, allowWhiteSneaker) => {
    if (x >= 413 && x <= 483) return true;
    const idx = y * W + x;
    if (baseBodyMask[idx] || footCover[idx]) return false;
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (allowWhiteSneaker) {
      if (chroma <= 12 && lum < 188) return true;
    } else {
      if (chroma <= 13 && lum > 102 && lum < 208) return true;
      if (y < 1095 && (x < 350 || x > 544) && lum > 95) return true;
    }
    return false;
  };

  // SHOES: Sneakers
  const sneakersMask = extractGarmentMask(casualBuf, baseBuf, baseBodyMask, {
    x0: 344, y0: 1058, x1: 554, y1: 1166,
  }, {
    bgThresh: 20,
    baseFloorThresh: 34,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[448, 1085], [448, 1125], [448, 1152]],
    customRejectFn: (x, y, r, g, b) => rejectShoeFloorShadow(x, y, r, g, b, true),
    minComponentSize: 300,
  });
  exportColorVariants('shoes', 'sneakers', extendShoeOverToes(buildRgbaLayer(casualBuf, sneakersMask)), ['white', 'off-white', 'cream', 'beige', 'grey', 'black', 'navy', 'brown', 'tan'], {
    preservePixelFn: (r, g, b, _x, y) => y >= 1143 && r > 180 && g > 180 && b > 180,
  });

  // SHOES: Loafers
  const loafersMask = extractGarmentMask(officeBuf, baseBuf, baseBodyMask, {
    x0: 344, y0: 1062, x1: 554, y1: 1166,
  }, {
    bgThresh: 18,
    baseFloorThresh: 34,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[448, 1085], [448, 1125], [448, 1152]],
    customRejectFn: (x, y, r, g, b) => rejectShoeFloorShadow(x, y, r, g, b, false),
    minComponentSize: 300,
  });
  exportColorVariants('shoes', 'loafers', extendShoeOverToes(buildRgbaLayer(officeBuf, loafersMask)), ['dark-brown', 'black', 'brown', 'tan', 'burgundy', 'maroon', 'camel']);

  // SHOES: Formal Oxfords
  const oxfordsMask = extractGarmentMask(smartBuf, baseBuf, baseBodyMask, {
    x0: 344, y0: 1062, x1: 554, y1: 1166,
  }, {
    bgThresh: 18,
    baseFloorThresh: 34,
    useBaseBodyProtection: true,
    excludeMatchedSkin: true,
    extraBgSeeds: [[448, 1085], [448, 1125], [448, 1152]],
    customRejectFn: (x, y, r, g, b) => rejectShoeFloorShadow(x, y, r, g, b, false),
    minComponentSize: 300,
  });
  exportColorVariants('shoes', 'formal-shoes', extendShoeOverToes(buildRgbaLayer(smartBuf, oxfordsMask)), ['dark-brown', 'brown', 'black', 'tan', 'burgundy'], {
    meanLumOverride: 75,
  });

  // WATCH: Metal Watch & Leather Watch (tight wrist bounds excluding shirt cuff)
  const metalWatchMask = new Uint8Array(W * H);
  for (let y = 595; y < 616; y++) {
    for (let x = 553; x < 587; x++) {
      const i = (y * W + x) * 4;
      const r = smartBuf[i], g = smartBuf[i + 1], b = smartBuf[i + 2];
      const br = baseBuf[i], bg = baseBuf[i + 1], bb = baseBuf[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const diff = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
      if (diff > 35 && lum < 192 && !isWarmSkin(r, g, b)) metalWatchMask[y * W + x] = 255;
    }
  }
  exportColorVariants('watch', 'metal-watch', buildRgbaLayer(smartBuf, refineAlphaMask(keepLargeComponents(metalWatchMask, 553, 595, 587, 616, 35), 553, 595, 587, 616, 1)), ['silver', 'grey', 'black', 'navy', 'charcoal']);

  const leatherWatchMask = new Uint8Array(W * H);
  for (let y = 596; y < 616; y++) {
    for (let x = 553; x < 587; x++) {
      const i = (y * W + x) * 4;
      const r = officeBuf[i], g = officeBuf[i + 1], b = officeBuf[i + 2];
      const br = baseBuf[i], bg = baseBuf[i + 1], bb = baseBuf[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const diff = Math.abs(r - br) + Math.abs(g - bg) + Math.abs(b - bb);
      if (diff > 40 && lum < 175 && !isWarmSkin(r, g, b)) leatherWatchMask[y * W + x] = 255;
    }
  }
  exportColorVariants('watch', 'leather-watch', buildRgbaLayer(officeBuf, refineAlphaMask(keepLargeComponents(leatherWatchMask, 553, 596, 587, 616, 35), 553, 596, 587, 616, 1)), ['dark-brown', 'brown', 'tan', 'black'], {
    meanLumOverride: 85,
  });

  // BAG: Briefcase
  const briefcaseMask = extractGarmentMask(officeBuf, baseBuf, baseBodyMask, {
    x0: 255, y0: 635, x1: 376, y1: 915,
  }, {
    bgThresh: 24,
    baseFloorThresh: 28,
    useBaseBodyProtection: false,
    excludeMatchedSkin: false,
    excludeSkinZoneFn: (x, y, r, g, b) => y < 695 && x > 296 && isWarmSkin(r, g, b),
    extraBgSeeds: [[370, 740], [370, 860], [335, 675]],
    customRejectFn: (_x, _y, r, g, b) => {
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      return chroma < 14 && (0.299 * r + 0.587 * g + 0.114 * b) < 175;
    },
    minComponentSize: 600,
  });
  exportColorVariants('bag', 'briefcase', buildRgbaLayer(officeBuf, briefcaseMask), ['dark-brown', 'black', 'brown', 'tan', 'camel'], {
    preservePixelFn: (r, g, b) => r > 180 && g > 180 && b > 180 && Math.abs(r - b) < 12,
  });

  // BAG: Canvas Tote
  const toteMask = extractGarmentMask(casualBuf, baseBuf, baseBodyMask, {
    x0: 235, y0: 635, x1: 384, y1: 1005,
  }, {
    bgThresh: 24,
    baseFloorThresh: 28,
    useBaseBodyProtection: false,
    excludeMatchedSkin: false,
    excludeSkinZoneFn: (x, y, r, g, b) => y < 705 && x > 295 && isWarmSkin(r, g, b),
    extraBgSeeds: [[375, 740], [375, 860], [340, 725]],
    customRejectFn: (x, y, r, g, b) => x > 350 && y > 695 && (0.299 * r + 0.587 * g + 0.114 * b) < 165,
    minComponentSize: 600,
  });
  exportColorVariants('bag', 'tote', buildRgbaLayer(casualBuf, toteMask), ['beige', 'cream', 'off-white', 'tan', 'black', 'olive', 'sage', 'navy']);

  // BAG: Backpack straps (unshifted weekendBuf -> both left and right straps align cleanly)
  const backpackMask = new Uint8Array(W * H);
  for (let y = 232; y < 500; y++) {
    for (let x = 345; x < 555; x++) {
      const idx = y * W + x;
      if (!baseBodyMask[idx]) continue;
      const i = idx * 4;
      const r = weekendBuf[i], g = weekendBuf[i + 1], b = weekendBuf[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const isLeftStrap = x >= 348 && x <= 394 && y >= 232 && y <= 495;
      const isRightStrap = x >= 506 && x <= 550 && y >= 232 && y <= 495;
      if ((isLeftStrap || isRightStrap) && lum < 194 && (r - b) < 14 && !isWarmSkin(r, g, b)) {
        backpackMask[idx] = 255;
      }
    }
  }
  const cleanBackpack = refineAlphaMask(keepLargeComponents(backpackMask, 345, 232, 555, 500, 120), 345, 232, 555, 500, 1);
  exportColorVariants('bag', 'backpack', buildRgbaLayer(weekendBuf, cleanBackpack), ['black', 'charcoal', 'olive', 'forest-green', 'navy', 'grey', 'brown', 'tan']);

  console.log('V4 transparent PNG extraction finished!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

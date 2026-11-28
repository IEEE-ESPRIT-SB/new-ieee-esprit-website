/**
 * Builds the flying frame sequence from public/images/PEGASUS.PNG.
 *
 * That file is a 736x736 JPEG (despite the extension) of the branch's Pegasus
 * logo rendered on a near-black backdrop. It has no alpha, so the first job is
 * to recover a matte from the luminance: the backdrop sits below ~24, the lit
 * figure above ~110. Luminance-as-coverage keeps the soft smoky edge of the
 * render, and un-premultiplying the colour keeps the bronze highlights from
 * going muddy once the black is gone.
 *
 * The flap is the same idea as build-frames.js: the pose is front-facing with
 * the wings already spread, so a stroke reads mostly as the span
 * foreshortening. Each frame is a per-pixel warp that:
 *
 *   - compresses/extends the span, the amount growing toward the tips so the
 *     wings bend while the body stays put;
 *   - blends two horizontal anchors vertically, because the body hangs to the
 *     left of the span centre;
 *   - lifts the tips and bobs the body in phase with the compression.
 *
 * Every frame is rendered from the same base, never from the previous frame,
 * so the cycle cannot drift or accumulate resampling loss. The cycle is then
 * cropped with one shared window taken from the union of all frames, which
 * keeps the loop registered.
 *
 * Outputs, all derived from the same source:
 *   public/images/pegasus-logo.webp        neutral frame, used as the static
 *                                          stand-in before WebGL is ready
 *   public/images/pegasus-logo-flight.webp 4x4 sprite sheet
 *   src/lib/pegasusFrames.js               dimensions shared with the component
 *
 * Usage: node scripts/pegasus/build-logo-frames.js
 */
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = path.join(ROOT, "public", "images", "PEGASUS.PNG");
const CUTOUT_PATH = path.join(ROOT, "public", "images", "pegasus-logo.webp");
const SHEET_PATH = path.join(ROOT, "public", "images", "pegasus-logo-flight.webp");
const MANIFEST = path.join(ROOT, "src", "lib", "pegasusFrames.js");

// --- Matte ---------------------------------------------------------------------
// Anything darker than LO is backdrop (including JPEG grain in the black);
// anything above HI is fully solid. In between is the glow around the figure.
const ALPHA_LO = 24;
const ALPHA_HI = 110;
// Un-premultiplying brightens the colour, capped so grain in the dark corners
// cannot turn into confetti when its coverage is tiny.
const MAX_BOOST = 2.1;
const MIN_ALPHA = 0.012;

// --- Geometry ------------------------------------------------------------------
const FRAMES = 16;
const COLS = 4;
const ROWS = 4;

// Work buffer: the art is square, and the wings need room to extend into on
// the widest stroke.
const BUF_W = 460;
const PAD = 0.09;
const CONTENT_W = Math.round(BUF_W * (1 - PAD * 2));
const CONTENT_H = CONTENT_W;
const BUF_H = Math.round(CONTENT_H / (1 - PAD * 2));
const OX = Math.round((BUF_W - CONTENT_W) / 2);
const OY = Math.round((BUF_H - CONTENT_H) / 2);

// --- Flap amplitudes, as fractions of the content box ---------------------------
// Kept restrained: the 3D flight is the dominant layer, this only supplies the
// stroke, and the statue-like shading should not visibly stretch.
const SPAN_AMP = 0.11;
const TIP_LIFT = 0.045;
const BOB = 0.012;
const SQUASH = 0.02;
const BANK_DEG = 1.4;
const CURVE = 1.6;

const MARGIN = 6;

// --- Helpers -------------------------------------------------------------------
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Bilinear sample of a premultiplied RGBA buffer, with edge clamping. */
function samplePremul(buf, w, h, x, y, out) {
  if (x < 0) x = 0;
  if (y < 0) y = 0;
  if (x > w - 1) x = w - 1;
  if (y > h - 1) y = h - 1;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const i00 = (y0 * w + x0) * 4;
  const i10 = (y0 * w + x1) * 4;
  const i01 = (y1 * w + x0) * 4;
  const i11 = (y1 * w + x1) * 4;
  for (let c = 0; c < 4; c++) {
    const a = buf[i00 + c] + (buf[i10 + c] - buf[i00 + c]) * fx;
    const b = buf[i01 + c] + (buf[i11 + c] - buf[i01 + c]) * fx;
    out[c] = a + (b - a) * fy;
  }
}

/**
 * Inverts X * (1 - a*|X|^p) = target for X. The map is monotonic, so a short
 * bisection is both sufficient and stable for the small `a` used here.
 */
function invertSpan(target, a, p) {
  const sign = target < 0 ? -1 : 1;
  const t = Math.abs(target);
  if (t < 1e-6) return 0;
  let lo = 0;
  let hi = 2;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (mid * (1 - a * Math.pow(mid, p)) < t) lo = mid;
    else hi = mid;
  }
  return sign * ((lo + hi) / 2);
}

function premul(buf) {
  const out = Buffer.from(buf);
  for (let i = 0; i < out.length; i += 4) {
    const k = out[i + 3] / 255;
    out[i] = Math.round(out[i] * k);
    out[i + 1] = Math.round(out[i + 1] * k);
    out[i + 2] = Math.round(out[i + 2] * k);
  }
  return out;
}

/** Un-premultiplies in place so sharp gets straight alpha back. */
function unpremul(buf) {
  for (let i = 0; i < buf.length; i += 4) {
    const a = buf[i + 3];
    if (a === 0) {
      buf[i] = buf[i + 1] = buf[i + 2] = buf[i + 3] = 0;
      continue;
    }
    const k = 255 / a;
    buf[i] = Math.min(255, Math.round(buf[i] * k));
    buf[i + 1] = Math.min(255, Math.round(buf[i + 1] * k));
    buf[i + 2] = Math.min(255, Math.round(buf[i + 2] * k));
  }
  return buf;
}

/** Renders one frame. Input and output are premultiplied. */
function warpFrame(base, phase, geo) {
  const bw = BUF_W;
  const bh = BUF_H;
  const out = Buffer.alloc(bw * bh * 4);
  const halfSpanPx = geo.halfSpan * CONTENT_W;
  const tipLiftPx = TIP_LIFT * CONTENT_H;
  const bobPx = BOB * CONTENT_H;
  const pivotY = OY + geo.pivotY * CONTENT_H;

  const flap = Math.sin(2 * Math.PI * phase);
  const a = SPAN_AMP * flap;
  const tipLift = TIP_LIFT * flap;
  const bob = BOB * flap;
  const squash = 1 - SQUASH * flap;
  const bank = ((BANK_DEG * Math.sin(2 * Math.PI * phase + Math.PI / 2)) * Math.PI) / 180;
  const cosB = Math.cos(-bank);
  const sinB = Math.sin(-bank);

  const px = [0, 0, 0, 0];

  for (let dy = 0; dy < bh; dy++) {
    const v = (dy + 0.5 - OY) / CONTENT_H;
    const bodyT = smoothstep(geo.bodyTop, geo.bodyBottom, v);
    const anchorX = OX + lerp(geo.spanCx, geo.bodyAxis, bodyT) * CONTENT_W;

    for (let dx = 0; dx < bw; dx++) {
      // 1. horizontal: invert the radial span compression
      const target = (dx - anchorX) / halfSpanPx;
      const Xs = Math.max(-1.4, Math.min(1.4, invertSpan(target, a, CURVE)));
      let sx = anchorX + Xs * halfSpanPx;

      // 2. vertical: tip lift only where the wings are, plus the body bob
      const Xn = Math.abs(target);
      let sy = dy + 0.5 - tipLiftPx * Xn * Xn * (1 - bodyT) + bobPx * bodyT;

      // 3. whole-figure squash and bank, about the body pivot
      sx = anchorX + (sx - anchorX) / squash;
      sy = pivotY + (sy - pivotY) / squash;
      const rx = sx - anchorX;
      const ry = sy - pivotY;
      sx = anchorX + rx * cosB - ry * sinB;
      sy = pivotY + rx * sinB + ry * cosB;

      // 4. 2x2 supersample, so thin wing edges do not alias as they scale
      let r = 0, g = 0, b = 0, al = 0;
      for (let syi = 0; syi < 2; syi++) {
        for (let sxi = 0; sxi < 2; sxi++) {
          samplePremul(base, bw, bh, sx - 0.25 + sxi * 0.5, sy - 0.25 + syi * 0.5, px);
          r += px[0]; g += px[1]; b += px[2]; al += px[3];
        }
      }

      const i = (dy * bw + dx) * 4;
      out[i] = r / 4;
      out[i + 1] = g / 4;
      out[i + 2] = b / 4;
      out[i + 3] = al / 4;
    }
  }
  return { data: out, flap };
}

function measure(buf, w, h) {
  let minX = w, maxX = -1, minY = h, maxY = -1, cov = 0;
  let sumX = 0;
  let sumA = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = buf[(y * w + x) * 4 + 3];
      if (a > 16) {
        cov++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        sumX += x * a;
        sumA += a;
      }
    }
  }
  return { minX, maxX, minY, maxY, cov, centroidX: sumA ? sumX / sumA : w / 2 };
}

/** Turns the lit JPEG into straight-alpha RGBA at the source resolution. */
async function loadMatte() {
  const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const out = Buffer.alloc(w * h * 4);

  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    let a = smoothstep(ALPHA_LO, ALPHA_HI, luma);
    a = Math.pow(a, 0.88);
    a = a < MIN_ALPHA ? 0 : clamp01(a);

    // Straight alpha over the navy backdrop: colour = pixel / coverage puts
    // back what the black background was hiding, so the highlights stay lit
    // instead of being multiplied down twice.
    const boost = Math.min(MAX_BOOST, 1 / Math.max(a, 1 / MAX_BOOST));
    out[j] = Math.min(255, Math.round(data[i] * boost));
    out[j + 1] = Math.min(255, Math.round(data[i + 1] * boost));
    out[j + 2] = Math.min(255, Math.round(data[i + 2] * boost));
    out[j + 3] = Math.round(a * 255);
  }

  return { data: out, width: w, height: h };
}

(async () => {
  const matte = await loadMatte();
  const m0 = measure(matte.data, matte.width, matte.height);
  if (m0.cov === 0) throw new Error("the matte came out empty — check ALPHA_LO/ALPHA_HI.");

  // Crop a little outside the figure so the glow is not cut off, then resize to
  // the working content box.
  const mx = Math.round((m0.maxX - m0.minX + 1) * 0.015);
  const my = Math.round((m0.maxY - m0.minY + 1) * 0.015);
  const cropX = Math.max(0, m0.minX - mx);
  const cropY = Math.max(0, m0.minY - my);
  const cropW = Math.min(matte.width - cropX, m0.maxX - m0.minX + 1 + mx * 2);
  const cropH = Math.min(matte.height - cropY, m0.maxY - m0.minY + 1 + my * 2);

  const art = await sharp(matte.data, {
    raw: { width: matte.width, height: matte.height, channels: 4 },
  })
    .extract({ left: cropX, top: cropY, width: cropW, height: cropH })
    .resize(CONTENT_W, CONTENT_H, { fit: "fill", kernel: "lanczos3" })
    .raw()
    .toBuffer();

  const base = Buffer.alloc(BUF_W * BUF_H * 4);
  for (let y = 0; y < CONTENT_H; y++) {
    // Copy from `art` rather than from `base` itself: same-buffer copies with
    // overlapping regions silently corrupt the result.
    art.copy(base, ((y + OY) * BUF_W + OX) * 4, y * CONTENT_W * 4, (y + 1) * CONTENT_W * 4);
  }
  const premultiplied = premul(base);

  // Landmarks, measured from the padded alpha mask. The body band sits in the
  // lower third of the figure; the weighted centroid there is its axis.
  const bm = measure(premultiplied, BUF_W, BUF_H);
  const contentTop = (bm.minY - OY) / CONTENT_H;
  const contentBottom = (bm.maxY - OY + 1) / CONTENT_H;
  const bodyTop = Math.max(0.4, contentTop + (contentBottom - contentTop) * 0.62);
  const bodyBottom = Math.min(1, contentTop + (contentBottom - contentTop) * 0.86);

  let bodySum = 0;
  let bodyWeight = 0;
  for (let y = Math.floor(OY + bodyTop * CONTENT_H); y < Math.floor(OY + bodyBottom * CONTENT_H); y++) {
    for (let x = 0; x < BUF_W; x++) {
      const a = premultiplied[(y * BUF_W + x) * 4 + 3];
      if (a > 16) {
        bodySum += x * a;
        bodyWeight += a;
      }
    }
  }

  const geo = {
    spanCx: 0.5, // span centre of the padded content box
    halfSpan: 0.5,
    bodyAxis: clamp01(bodyWeight ? (bodySum / bodyWeight - OX) / CONTENT_W : 0.5),
    bodyTop,
    bodyBottom,
    pivotY: Math.min(0.98, bodyBottom),
  };
  console.log(
    `  matte ${matte.width}x${matte.height} → crop ${cropW}x${cropH} at ${cropX},${cropY}\n` +
      `  content ${CONTENT_W}x${CONTENT_H} in ${BUF_W}x${BUF_H} at ${OX},${OY}\n` +
      `  body axis ${geo.bodyAxis.toFixed(3)}, band ${bodyTop.toFixed(3)}..${bodyBottom.toFixed(3)}`
  );

  // --- Render the cycle -------------------------------------------------------
  const rendered = [];
  const stats = [];
  let uMinX = BUF_W, uMaxX = -1, uMinY = BUF_H, uMaxY = -1;

  for (let f = 0; f < FRAMES; f++) {
    const { data, flap } = warpFrame(premultiplied, f / FRAMES, geo);
    const m = measure(data, BUF_W, BUF_H);

    if (m.cov === 0) throw new Error(`frame ${f} came out empty.`);
    if (m.minX === 0 || m.maxX === BUF_W - 1 || m.minY === 0 || m.maxY === BUF_H - 1) {
      throw new Error(
        `frame ${f} (flap ${flap.toFixed(2)}) hit the padding edge: ` +
          `bbox ${m.minX},${m.minY}..${m.maxX},${m.maxY} in ${BUF_W}x${BUF_H}. ` +
          `Reduce SPAN_AMP/TIP_LIFT or increase the padding.`
      );
    }

    uMinX = Math.min(uMinX, m.minX);
    uMaxX = Math.max(uMaxX, m.maxX);
    uMinY = Math.min(uMinY, m.minY);
    uMaxY = Math.max(uMaxY, m.maxY);

    stats.push({
      f,
      flap: +flap.toFixed(3),
      span: m.maxX - m.minX + 1,
      cx: +((m.minX + m.maxX) / 2).toFixed(1),
      top: m.minY,
      bottom: m.maxY,
      cov: +(m.cov / (BUF_W * BUF_H)).toFixed(4),
    });
    rendered.push(data);
  }

  console.log(`\n  ${FRAMES} frames rendered, none clipped`);
  stats.forEach((s) =>
    console.log(
      `  ${String(s.f).padStart(4)} ${String(s.flap).padStart(6)} ${String(s.span).padStart(6)} ` +
        `${String(s.cx).padStart(6)} ${String(s.top).padStart(4)} ${String(s.bottom).padStart(6)}  ${s.cov.toFixed(4)}`
    )
  );

  // --- One shared crop over the union of the cycle ----------------------------
  const FRAME_W = uMaxX - uMinX + 1 + MARGIN * 2;
  const FRAME_H = uMaxY - uMinY + 1 + MARGIN * 2;
  const offX = MARGIN - uMinX;
  const offY = MARGIN - uMinY;

  const frames = [];
  for (const data of rendered) {
    const cropped = Buffer.alloc(FRAME_W * FRAME_H * 4); // transparent by default
    for (let y = 0; y < BUF_H; y++) {
      const dy = y + offY;
      if (dy < 0 || dy >= FRAME_H) continue;
      for (let x = 0; x < BUF_W; x++) {
        const dx = x + offX;
        if (dx < 0 || dx >= FRAME_W) continue;
        const src = (y * BUF_W + x) * 4;
        data.copy(cropped, (dy * FRAME_W + dx) * 4, src, src + 4);
      }
    }
    frames.push(
      await sharp(unpremul(cropped), {
        raw: { width: FRAME_W, height: FRAME_H, channels: 4 },
      })
        .png({ compressionLevel: 0 })
        .toBuffer()
    );
  }

  // --- Pack the grid ----------------------------------------------------------
  const sheetW = FRAME_W * COLS;
  const sheetH = FRAME_H * ROWS;
  const grid = sharp({
    create: {
      width: sheetW,
      height: sheetH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  }).composite(
    frames.map((input, i) => ({
      input,
      left: (i % COLS) * FRAME_W,
      top: Math.floor(i / COLS) * FRAME_H,
    }))
  );

  const sheet = await grid
    .clone()
    .webp({ quality: 72, alphaQuality: 80, effort: 6 })
    .toBuffer();
  fs.writeFileSync(SHEET_PATH, sheet);

  // The neutral frame doubles as the static stand-in, so the swap to WebGL is
  // pixel-identical in framing.
  const neutral = await sharp(frames[0]).webp({ quality: 88, alphaQuality: 90, effort: 6 }).toBuffer();
  fs.writeFileSync(CUTOUT_PATH, neutral);

  console.log(`\n  crop ${uMinX},${uMinY}..${uMaxX},${uMaxY} + ${MARGIN}px -> frame ${FRAME_W}x${FRAME_H}`);
  console.log(`  sheet ${sheetW}x${sheetH} -> ${path.relative(ROOT, SHEET_PATH)} ${(sheet.length / 1024).toFixed(0)} KB`);
  console.log(`  stand-in ${FRAME_W}x${FRAME_H} -> ${path.relative(ROOT, CUTOUT_PATH)} ${(neutral.length / 1024).toFixed(0)} KB`);

  // --- Manifest ---------------------------------------------------------------
  fs.writeFileSync(
    MANIFEST,
    `// Generated by scripts/pegasus/build-logo-frames.js — do not edit by hand.
//
// ${FRAMES} frames of a flying cycle, packed left-to-right then top-to-bottom into
// one ${COLS}x${ROWS} sprite sheet. The loop is played by moving the texture offset,
// so the whole animation costs a single texture and a single draw call.

export const FLIGHT_FRAMES = ${FRAMES};
export const FLIGHT_COLS = ${COLS};
export const FLIGHT_ROWS = ${ROWS};
export const FLIGHT_FRAME_W = ${FRAME_W};
export const FLIGHT_FRAME_H = ${FRAME_H};
export const FLIGHT_SHEET = "/images/pegasus-logo-flight.webp";

// Neutral frame, used as the static stand-in before WebGL has drawn anything.
export const PEGASUS_SOURCE = "/images/pegasus-logo.webp";
export const PEGASUS_SOURCE_W = ${FRAME_W};
export const PEGASUS_SOURCE_H = ${FRAME_H};
`,
    "utf8"
  );

  const spans = stats.map((s) => s.span);
  const neutralSpan = stats[0].span;
  console.log(
    `\n  span ${Math.min(...spans)}..${Math.max(...spans)} px, neutral ${neutralSpan} ` +
      `(+${(((Math.max(...spans) - neutralSpan) / neutralSpan) * 100).toFixed(0)}% / ` +
      `${(((neutralSpan - Math.min(...spans)) / neutralSpan) * 100).toFixed(0)}%)`
  );
  console.log(`  centre drift ${(Math.max(...stats.map((s) => s.cx)) - Math.min(...stats.map((s) => s.cx))).toFixed(1)} px`);
})();

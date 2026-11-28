/**
 * Builds a flying frame sequence from the single pegasus cutout.
 *
 * The cutout is a front-facing Pegasus with the wings already spread, so a flap
 * cannot be produced by rotating parts: in a front view a flap is mostly the
 * span foreshortening. Each frame is therefore produced by a per-pixel warp that:
 *
 *   - compresses/extends the span, with the amount growing toward the wing tips
 *     (a radial power curve) so the wings bend while the body stays put;
 *   - uses two horizontal anchors, blended vertically, because this pose is
 *     asymmetric: the wings are centred on the span midpoint while the body
 *     hangs noticeably to the left of it. A single anchor would make the body
 *     slide sideways on every stroke;
 *   - lifts the tips and bobs the body, in phase with the compression, so the
 *     upstroke and downstroke read as one continuous cycle.
 *
 * Every frame is generated from the same downscaled base, never from the
 * previous frame, so the cycle cannot drift or accumulate resampling loss.
 *
 * The cutout is cropped tight against its own edges, so the wings-down half of
 * the cycle would run out of frame. The base is therefore padded with real
 * transparency, the whole cycle is measured, and every frame is cropped with
 * one shared window taken from the union of all frames. That keeps the loop
 * registered, guarantees no frame is ever clipped, and wastes no padding.
 *
 * Usage: node scripts/pegasus/build-frames.js
 */
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const SRC = path.join(ROOT, "public", "images", "pegasus-cutout.webp");
const SHEET_PATH = path.join(ROOT, "public", "images", "pegasus-flight.webp");
const MANIFEST = path.join(ROOT, "src", "lib", "pegasusFrames.js");

// --- Geometry -----------------------------------------------------------------
// The sheet is a 4x4 grid of 16 frames.
const SRC_W = 1155;
const SRC_H = 1470;
const FRAMES = 16;
const COLS = 4;
const ROWS = 4;

// The base buffer is larger than the art so the wings have room to extend into.
// 0.82 keeps the padded buffer close to the original framing while leaving
// enough transparent border for the widest stroke.
const BUF_W = 460;
const PAD = (1 - 0.82) / 2;
const CONTENT_W = Math.round(BUF_W * (1 - PAD * 2));
const CONTENT_H = Math.round(CONTENT_W * (SRC_H / SRC_W));
const BUF_H = Math.round(CONTENT_H / (1 - PAD * 2));
const OX = Math.round((BUF_W - CONTENT_W) / 2);
const OY = Math.round((BUF_H - CONTENT_H) / 2);

// --- Landmarks, as fractions of the source image --------------------------------
// Measured from the alpha silhouette of the cutout itself:
//   widest row  y=735, x 10..1144  -> span centre 0.5, half span 0.4909
//   body        y 990..1300        -> axis x=340
//   rotation pivot at the body
const SPAN_CX = 0.5;
const HALF_SPAN = (1144 - 10) / 2 / SRC_W;
const BODY_AXIS = 340 / SRC_W;
const BODY_TOP = 1000 / SRC_H;
const BODY_BOT = 1180 / SRC_H;
const PIVOT_Y = 1150 / SRC_H;

// --- Flap amplitudes, as fractions of the content box -------------------------
// Deliberately restrained: the figure has to stay comfortably inside its frame
// for the entire cycle, and the existing 3D motion should stay the dominant
// layer rather than competing with the sprite.
const SPAN_AMP = 0.15; // peak change in span, tips moving most
const TIP_LIFT = 0.055; // vertical sweep of the tips
const BOB = 0.016; // body rise and fall
const SQUASH = 0.022; // whole-figure squash on each stroke
const BANK_DEG = 1.6; // gentle sway
const CURVE = 1.7; // radial power: how much more the tips move than the body

const MARGIN = 6; // px of transparent padding kept around the cropped cycle

// The art is a soft, heavily glow-filtered silhouette, so it tolerates a much
// lower encode quality than line art would. Overridable to sweep the trade-off.
const QUALITY = Number(process.env.QUALITY ?? 62);
const ALPHA_QUALITY = Number(process.env.ALPHA_QUALITY ?? 65);

// --- Helpers -------------------------------------------------------------------
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;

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

/**
 * Renders one frame. The base is premultiplied; the output is premultiplied too
 * so the caller can measure it directly, and un-premultiplies once on crop.
 */
function warpFrame(base, phase) {
  const bw = BUF_W;
  const bh = BUF_H;
  const out = Buffer.alloc(bw * bh * 4);
  const halfSpanPx = HALF_SPAN * CONTENT_W;
  const tipLiftPx = TIP_LIFT * CONTENT_H;
  const bobPx = BOB * CONTENT_H;
  const pivotY = OY + PIVOT_Y * CONTENT_H;

  // One full sine cycle per loop, and because it starts at phase 0 the first and
  // last frames are neighbours of the same neutral pose, so the loop joins.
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
    // Vertical position as a fraction of the source, used for the anchor blend.
    const v = (dy + 0.5 - OY) / CONTENT_H;
    const bodyT = smoothstep(BODY_TOP, BODY_BOT, v);
    const anchorX = OX + lerp(SPAN_CX, BODY_AXIS, bodyT) * CONTENT_W;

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

function measure(buf) {
  let minX = BUF_W, maxX = -1, minY = BUF_H, maxY = -1, cov = 0;
  for (let y = 0; y < BUF_H; y++) {
    for (let x = 0; x < BUF_W; x++) {
      if (buf[(y * BUF_W + x) * 4 + 3] > 16) {
        cov++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, maxX, minY, maxY, cov };
}

(async () => {
  console.log(`  base buffer ${BUF_W}x${BUF_H}, art ${CONTENT_W}x${CONTENT_H} at ${OX},${OY}`);

  // 1. Downscale the source once into the padded buffer, with real transparency
  //    around it so the extended strokes have somewhere to go.
  const art = await sharp(SRC)
    .resize(CONTENT_W, CONTENT_H, { fit: "fill", kernel: "lanczos3" })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const base = Buffer.alloc(BUF_W * BUF_H * 4);
  for (let y = 0; y < CONTENT_H; y++) {
    // Copy from `art` rather than from `base` itself: same-buffer copies with
    // overlapping regions silently corrupt the result.
    art.copy(base, ((y + OY) * BUF_W + OX) * 4, y * CONTENT_W * 4, (y + 1) * CONTENT_W * 4);
  }
  console.log(`  art downscaled to ${CONTENT_W}x${CONTENT_H} (lanczos3)`);

  // 2. Render every frame from that one base, and measure each.
  const rendered = [];
  const stats = [];
  let uMinX = BUF_W, uMaxX = -1, uMinY = BUF_H, uMaxY = -1;

  for (let f = 0; f < FRAMES; f++) {
    const { data, flap } = warpFrame(base, f / FRAMES);
    const m = measure(data);

    // A blank frame would otherwise sail through every other check and produce
    // a sheet that is quietly missing art.
    if (m.cov === 0) {
      throw new Error(`frame ${f} came out empty — the base buffer is not being populated.`);
    }

    // Clipping here would mean the amplitudes exceed the padding. Failing loudly
    // is better than shipping a half-cut wing.
    if (m.minX === 0 || m.maxX === BUF_W - 1 || m.minY === 0 || m.maxY === BUF_H - 1) {
      throw new Error(
        `frame ${f} (flap ${flap.toFixed(2)}) hit the padding edge: ` +
          `bbox ${m.minX},${m.minY}..${m.maxX},${m.maxY} in ${BUF_W}x${BUF_H}. ` +
          `Reduce SPAN_AMP/TIP_LIFT or increase the padding.`
      );
    }

    if (m.minX < uMinX) uMinX = m.minX;
    if (m.maxX > uMaxX) uMaxX = m.maxX;
    if (m.minY < uMinY) uMinY = m.minY;
    if (m.maxY > uMaxY) uMaxY = m.maxY;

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
  console.log("\n  frame  flap   span    cx   top bottom  coverage");
  stats.forEach((s) =>
    console.log(
      `  ${String(s.f).padStart(4)} ${String(s.flap).padStart(6)} ${String(s.span).padStart(6)} ` +
        `${String(s.cx).padStart(6)} ${String(s.top).padStart(4)} ${String(s.bottom).padStart(6)}  ${s.cov.toFixed(4)}`
    )
  );

  // 3. One shared crop covering the union of the cycle plus a safety margin.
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

  // 4. Pack the grid.
  const sheetW = FRAME_W * COLS;
  const sheetH = FRAME_H * ROWS;
  const grid = sharp({
    create: {
      width: sheetW,
      height: sheetH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  }).composite(frames.map((input, i) => ({
    input,
    left: (i % COLS) * FRAME_W,
    top: Math.floor(i / COLS) * FRAME_H,
  })));

  const sheet = await grid.clone().webp({ quality: QUALITY, alphaQuality: ALPHA_QUALITY, effort: 6 }).toBuffer();

  // A lossless copy, so the encode can be measured rather than guessed at.
  if (process.env.REF) {
    fs.writeFileSync(process.env.REF, await grid.clone().png({ compressionLevel: 0 }).toBuffer());
    console.log(`  lossless reference -> ${process.env.REF}`);
  }

  fs.writeFileSync(SHEET_PATH, sheet);
  console.log(`\n  crop ${uMinX},${uMinY}..${uMaxX},${uMaxY} + ${MARGIN}px margin -> frame ${FRAME_W}x${FRAME_H}`);
  console.log(`  sheet ${sheetW}x${sheetH} (${COLS}x${ROWS}) -> ${path.relative(ROOT, SHEET_PATH)}  ${(sheet.length / 1024).toFixed(0)} KB`);

  // 5. Manifest, so the component and the asset can never disagree.
  fs.writeFileSync(
    MANIFEST,
    `// Generated by scripts/pegasus/build-frames.js — do not edit by hand.
//
// ${FRAMES} frames of a flying cycle, packed left-to-right then top-to-bottom into
// one ${COLS}x${ROWS} sprite sheet. The loop is played by moving the texture offset,
// so the whole animation costs a single texture and a single draw call.

export const FLIGHT_FRAMES = ${FRAMES};
export const FLIGHT_COLS = ${COLS};
export const FLIGHT_ROWS = ${ROWS};
export const FLIGHT_FRAME_W = ${FRAME_W};
export const FLIGHT_FRAME_H = ${FRAME_H};
export const FLIGHT_SHEET = "/images/pegasus-flight.webp";
`,
    "utf8"
  );
  console.log(`  manifest -> ${path.relative(ROOT, MANIFEST)}`);

  // 6. Report on the cycle itself, so a regression is visible in the output.
  const spans = stats.map((s) => s.span);
  const covs = stats.map((s) => s.cov);
  const cxs = stats.map((s) => s.cx);
  const neutral = stats[0].span;
  console.log(`\n  span ${Math.min(...spans)}..${Math.max(...spans)} px, neutral ${neutral} ` +
    `(+${(((Math.max(...spans) - neutral) / neutral) * 100).toFixed(0)}% / ` +
    `${(((neutral - Math.min(...spans)) / neutral) * 100).toFixed(0)}% of travel)`);
  console.log(`  coverage ${Math.min(...covs).toFixed(4)}..${Math.max(...covs).toFixed(4)}`);
  console.log(`  centre drift ${(Math.max(...cxs) - Math.min(...cxs)).toFixed(1)} px (should be small)`);
  console.log(`  loop closes: frame 0 span ${stats[0].span} vs frame ${FRAMES / 2} span ${stats[FRAMES / 2].span}`);
})();

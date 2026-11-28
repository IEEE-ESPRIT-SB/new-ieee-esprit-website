/**
 * Measures what the sprite sheet encode actually costs, by comparing the WebP
 * against the lossless reference frame by frame. Reports the error over the
 * pixels the art actually covers, since the empty area tells us nothing.
 *
 * Usage: node scripts/pegasus/verify-frames.js
 */
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const SHEET = path.join(ROOT, "public", "images", "pegasus-flight.webp");
const REF = process.env.REF || path.join(ROOT, "node_modules", ".cache", "pegasus-ref.png");
const MANIFEST = path.join(ROOT, "src", "lib", "pegasusFrames.js");

const readManifest = () => {
  const src = fs.readFileSync(MANIFEST, "utf8");
  const num = (key) => Number(new RegExp(`${key} = (\\d+)`).exec(src)[1]);
  return {
    frames: num("FLIGHT_FRAMES"),
    cols: num("FLIGHT_COLS"),
    rows: num("FLIGHT_ROWS"),
    fw: num("FLIGHT_FRAME_W"),
    fh: num("FLIGHT_FRAME_H"),
  };
};

(async () => {
  // The lossless reference is optional. Without it the structural checks still
  // run; only the encode-fidelity measurement is skipped.
  const hasRef = fs.existsSync(REF);
  if (!hasRef) {
    console.log(`  no lossless reference at ${path.relative(ROOT, REF)}`);
    console.log('  (set REF=<path.png> when running build-frames.js to also measure encode error)');
  }

  const m = readManifest();
  const actual = await sharp(SHEET).metadata();
  const expectedW = m.fw * m.cols;
  const expectedH = m.fh * m.rows;

  console.log(`  manifest: ${m.frames} frames, ${m.cols}x${m.rows}, frame ${m.fw}x${m.fh}`);
  console.log(`  sheet:    ${actual.width}x${actual.height} ${actual.format} alpha=${actual.hasAlpha}`);

  let ok = true;
  const check = (label, pass, detail) => {
    console.log(`  ${pass ? "pass" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ''}`);
    if (!pass) ok = false;
  };

  check("sheet dimensions match the manifest", actual.width === expectedW && actual.height === expectedH,
    `${actual.width}x${actual.height} vs ${expectedW}x${expectedH}`);
  check("sheet keeps its alpha channel", actual.hasAlpha === true, `hasAlpha=${actual.hasAlpha}`);

  // Every cell must actually contain art: a blank frame would otherwise ship
  // silently, since the grid is uniform and nothing else would notice.
  const raw = await sharp(SHEET).ensureAlpha().raw().toBuffer();
  const c = raw.length / (actual.width * actual.height);
  const empties = [];
  for (let f = 0; f < m.frames; f++) {
    const ox = (f % m.cols) * m.fw;
    const oy = Math.floor(f / m.cols) * m.fh;
    let lit = 0;
    for (let y = 0; y < m.fh; y++) {
      for (let x = 0; x < m.fw; x++) {
        if (raw[((oy + y) * actual.width + (ox + x)) * c + 3] > 24) lit++;
      }
    }
    if (lit < 2000) empties.push(`frame ${f} (${lit} px)`);
  }
  check("every frame contains art", empties.length === 0, empties.join(', '));

  if (!hasRef) {
    console.log(`\n  sheet size: ${(fs.statSync(SHEET).size / 1024).toFixed(0)} KB`);
    console.log(ok ? '\n  sprite sheet verified' : '\n  sprite sheet FAILED verification');
    process.exit(ok ? 0 : 1);
    return;
  }

  const a = await sharp(REF).ensureAlpha().raw().toBuffer();
  const b = await sharp(SHEET).ensureAlpha().raw().toBuffer();
  check("reference is the same size", a.length === b.length, `${a.length} vs ${b.length}`);

  // Per-frame error, measured only where the reference is opaque enough to matter.
  let worstFrame = 0, worstErr = 0, sumErr = 0, frames = 0;
  let maxAlphaDrift = 0;
  for (let f = 0; f < m.frames; f++) {
    const ox = (f % m.cols) * m.fw;
    const oy = Math.floor(f / m.cols) * m.fh;
    let err = 0, n = 0, covered = 0;
    for (let y = 0; y < m.fh; y++) {
      for (let x = 0; x < m.fw; x++) {
        const i = ((oy + y) * actual.width + (ox + x)) * 4;
        const ra = a[i + 3];
        if (ra < 24) continue; // ignore the empty margin
        covered++;
        const dr = Math.abs(a[i] - b[i]);
        const dg = Math.abs(a[i + 1] - b[i + 1]);
        const db = Math.abs(a[i + 2] - b[i + 2]);
        const da = Math.abs(ra - b[i + 3]);
        if (da > maxAlphaDrift) maxAlphaDrift = da;
        err += dr + dg + db + da;
        n += 4;
      }
    }
    const mean = n ? err / n : 0;
    sumErr += mean;
    frames++;
    if (mean > worstErr) { worstErr = mean; worstFrame = f; }
    if (covered < 1000) {
      check(`frame ${f} has art`, false, `only ${covered} covered pixels`);
    }
  }

  console.log(`\n  mean abs error per channel: avg ${(sumErr / frames).toFixed(2)}, worst frame ${worstFrame} at ${worstErr.toFixed(2)}`);
  console.log(`  max alpha drift: ${maxAlphaDrift}/255`);
  console.log(`  sheet size: ${(fs.statSync(SHEET).size / 1024).toFixed(0)} KB`);

  // The art is a soft glowing silhouette, so a mean error in single digits is
  // invisible once the drop-shadow filter is applied. Anything above a couple of
  // dozen would start to show as banding along the wing edges.
  check("mean error stays imperceptible", sumErr / frames < 12, `${(sumErr / frames).toFixed(2)}`);
  check("alpha edges hold up", maxAlphaDrift < 40, `${maxAlphaDrift}/255`);

  console.log(ok ? "\n  sprite sheet verified" : "\n  sprite sheet FAILED verification");
  process.exit(ok ? 0 : 1);
})();

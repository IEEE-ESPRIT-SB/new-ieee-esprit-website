/**
 * Mirrors the in-app overlay into the standalone demo folder.
 *
 * The canonical source lives in src/lib/pegasus/ so the Next.js app can import
 * it with its own `three` dependency. The demo at ../pegasus is dependency-free
 * (vendored three) so it can be opened with any static server, which means the
 * two copies have to be kept in step. This script is that step.
 *
 * Usage: npm run pegasus:sync
 */
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..", "..");
const DEMO = path.join(ROOT, "..", "pegasus");

const copies = [
  [path.join(ROOT, "src", "lib", "pegasus", "pegasus.js"), path.join(DEMO, "pegasus.js")],
  [path.join(ROOT, "src", "lib", "pegasus", "pegasus.css"), path.join(DEMO, "pegasus.css")],
  [
    path.join(ROOT, "public", "images", "pegasus-logo.webp"),
    path.join(DEMO, "assets", "pegasus.webp"),
  ],
];

if (!fs.existsSync(DEMO)) {
  console.log(`No demo folder at ${DEMO}; nothing to sync.`);
  process.exit(0);
}

for (const [from, to] of copies) {
  if (!fs.existsSync(from)) {
    console.warn(`skip (missing source): ${from}`);
    continue;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  console.log(`→ ${path.relative(ROOT, to)}`);
}

console.log("Pegasus demo updated.");

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
// The default source (intro-source.mp4, kept out of git) and its verified frames:
// 0 = first frame, 128 = body starts sweeping at the camera, 137 = the only
// frame where the wing covers the whole screen (no sky in any corner).
const defaultSource = 'intro-source.mp4';
const verifiedSource = '3440eece0daeb4cb31c55124e8b9e2d48a0ad9c6185bcd40bb85c3002fac1d7b';
const verifiedFrames = [0, 128, 137];
const fps = 24;
const baseUrl = '/loading/pegasus';

function run(command, params) {
  const result = spawnSync(command, params, { encoding: 'utf8', cwd: root });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command}: ${result.stderr || result.signal}`);
  return result.stdout;
}

function probe(path) {
  return JSON.parse(run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_streams', '-show_format', '-of', 'json', path]));
}

function publishDirectory(source, destination) {
  mkdirSync(destination, { recursive: true });
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name);
    const to = join(destination, entry.name);
    if (entry.isDirectory()) publishDirectory(from, to);
    else renameSync(from, to);
  }
}

function generate() {
  const input = args[0] ?? defaultSource;
  // FFmpeg and Node resolve relative input paths from the same project directory.
  const source = readFileSync(resolve(root, input));
  const sha256 = createHash('sha256').update(source).digest('hex');
  if (args.length > 4 || (args.length < 4 && (args.length > 1 || sha256 !== verifiedSource))) {
    throw new Error('Usage: npm run generate:loader -- <video> <first-frame> <wing-sweep-frame> <full-coverage-frame> (zero-based source frames)');
  }
  const [first, sweep, last] = args.length === 4 ? args.slice(1).map(Number) : verifiedFrames;
  const inputInfo = probe(input);
  const [video] = inputInfo.streams;
  const timestamps = run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_frames',
    '-show_entries', 'frame=best_effort_timestamp_time', '-of', 'json', input]);
  const times = JSON.parse(timestamps).frames.map(frame => Number(frame.best_effort_timestamp_time));
  if (![first, sweep, last].every(index => Number.isInteger(index) && index >= 0 && Number.isFinite(times[index]))
    || first >= sweep || sweep > last || times[last] - times[first] > 30) {
    throw new Error('Select an ordered segment of up to 30 seconds using valid source-frame indices.');
  }
  if (video.sample_aspect_ratio && !['1:1', 'N/A'].includes(video.sample_aspect_ratio)) {
    throw new Error('Supply a square-pixel source so the responsive variants preserve its display proportions.');
  }

  const duration = Number((times[last] - times[first]).toFixed(6));
  const count = Math.ceil(duration * fps) + 1;
  const encoderVersion = run('ffmpeg', ['-version']).split('\n')[0];
  const fingerprint = createHash('sha256').update(JSON.stringify([sha256, first, sweep, last, encoderVersion]))
    .update(readFileSync(fileURLToPath(import.meta.url))).digest('hex').slice(0, 16);
  const assetPath = `${baseUrl}/${fingerprint}`;
  const output = join(root, 'public', baseUrl);
  mkdirSync(output, { recursive: true });
  const staging = mkdtempSync(join(output, '.generate-'));
  const media = join(staging, fingerprint);
  mkdirSync(media);
  const trim = `trim=start_frame=${first}:end_frame=${last + 1},setpts=PTS-STARTPTS`;

  const ffmpeg = (filter, options, path) => run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y',
    '-threads', '2', '-filter_threads', '2', '-i', input, '-map', '0:v:0', '-an', '-sn', '-dn',
    '-vf', filter, ...options, path]);
  const webp = quality => ['-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '4', '-threads', '2'];
  const still = (index, width, quality, path) => ffmpeg(
    `select=eq(n\\,${index}),scale=${width}:-2:flags=lanczos,setsar=1`, [...webp(quality), '-frames:v', '1', '-update', '1'], path,
  );

  try {
    const variants = {};
    for (const [name, maxWidth, quality] of [['desktop', 1280, 72], ['mobile', 800, 70]]) {
      const width = Math.floor(Math.min(maxWidth, video.width) / 2) * 2;
      const dir = join(media, name);
      mkdirSync(dir);
      ffmpeg(`${trim},tpad=stop_mode=clone:stop_duration=0.2,fps=${fps}:round=up,scale=${width}:-2:flags=lanczos,setsar=1`,
        [...webp(quality), '-frames:v', String(count), '-start_number', '1'], join(dir, 'frame-%04d.webp'));
      const filename = (index) => join(dir, `frame-${String(index).padStart(4, '0')}.webp`);
      still(first, width, quality, filename(1));
      still(last, width, quality, filename(count));
      const files = readdirSync(dir);
      if (files.length !== count) throw new Error(`Expected ${count} ${name} frames, found ${files.length}`);
      const dimensions = probe(filename(1)).streams[0];
      variants[name] = {
        width: dimensions.width,
        height: dimensions.height,
        frameUrlPattern: `${assetPath}/${name}/frame-{index}.webp`,
        bytes: files.reduce((sum, file) => sum + statSync(join(dir, file)).size, 0),
      };
    }

    const posterPath = join(media, 'poster.webp');
    still(first, Math.min(640, video.width), 77, posterPath);

    const videoWidth = Math.floor(Math.min(960, video.width) / 2) * 2;
    const mp4 = join(media, 'cinematic.mp4');
    ffmpeg(`${trim},tpad=stop_mode=clone:stop_duration=0.167,scale=${videoWidth}:-2:flags=lanczos,setsar=1`,
      ['-c:v', 'libx264', '-threads', '4', '-preset', 'slow', '-crf', '25', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart', '-map_metadata', '-1'], mp4);
    const encoded = probe(mp4);

    const manifest = {
      schemaVersion: 1,
      source: { filename: basename(input), sha256, width: video.width, height: video.height },
      durationSeconds: duration,
      fps,
      frameCount: count,
      firstUsableFrame: { sourceIndex: first, sourceTimestamp: times[first] },
      lastUsableFrame: { sourceIndex: last, sourceTimestamp: times[last] },
      wingSweepSourceTimestamp: times[sweep],
      wingCoverage: { sourceTimestamp: times[last], playbackSeconds: duration, frame: count },
      poster: { url: `${assetPath}/poster.webp`, bytes: statSync(posterPath).size },
      variants,
      video: {
        url: `${assetPath}/cinematic.mp4`, mime: 'video/mp4',
        width: encoded.streams[0].width, height: encoded.streams[0].height,
        durationSeconds: Number(encoded.format.duration), bytes: statSync(mp4).size,
      },
    };
    writeFileSync(join(staging, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    const destination = join(output, fingerprint);
    // Keep the published manifest pointing to a complete set throughout regeneration.
    if (readdirSync(output).includes(fingerprint)) publishDirectory(media, destination);
    else renameSync(media, destination);
    renameSync(join(staging, 'manifest.json'), join(output, 'manifest.json'));
    for (const entry of readdirSync(output)) {
      if (/^[a-f\d]{16}$/.test(entry) && entry !== fingerprint) rmSync(join(output, entry), { recursive: true });
    }
    console.log(JSON.stringify(manifest, null, 2));
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}

generate();

import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { setImmediate } from 'node:timers/promises';
import { test } from 'node:test';
import ts from 'typescript';

async function loadModule(name) {
  const source = new URL(`../src/components/pegasus-loader/${name}.ts`, import.meta.url);
  const { outputText } = ts.transpileModule(await readFile(source, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
}

const [{ isManifest, frameAt, frameUrl }, { transition, initialLifecycle }, { FrameBuffer }, { chooseBackend, shouldPlay }] =
  await Promise.all(['manifest', 'lifecycle', 'frame-buffer', 'policy'].map(loadModule));
const manifest = JSON.parse(await readFile(new URL('../public/loading/pegasus/manifest.json', import.meta.url)));

test('validates the generated manifest and rejects invalid timing, paths and coverage', () => {
  assert.equal(isManifest(manifest), true);
  for (const invalid of [
    null,
    { ...manifest, schemaVersion: 2 },
    { ...manifest, fps: 0 },
    { ...manifest, durationSeconds: NaN },
    { ...manifest, frameCount: manifest.frameCount - 1 },
    { ...manifest, wingCoverage: { ...manifest.wingCoverage, frame: 1 } },
    { ...manifest, poster: { ...manifest.poster, url: 'https://example.org/poster.webp' } },
    { ...manifest, variants: {} },
  ]) assert.equal(isManifest(invalid), false);
  assert.match(frameUrl(manifest.variants.mobile, 3), /mobile\/frame-0003\.webp$/);
});

test('publishes every manifest frame with the declared sequence byte total', async () => {
  const asset = path => new URL(`../public${path}`, import.meta.url);
  for (const variant of Object.values(manifest.variants)) {
    const directory = new URL('./', asset(frameUrl(variant, 1)));
    const names = (await readdir(directory)).sort();
    assert.equal(names.length, manifest.frameCount);
    const bytes = await Promise.all(names.map(async (name, index) => {
      const path = frameUrl(variant, index + 1);
      assert.equal(name, path.split('/').at(-1));
      return (await stat(asset(path))).size;
    }));
    assert.equal(bytes.reduce((total, size) => total + size, 0), variant.bytes);
  }
  for (const media of [manifest.poster, manifest.video]) {
    assert.equal((await stat(asset(media.url))).size, media.bytes);
  }
});

test('uses elapsed time for playback and clamps to the verified coverage frame', () => {
  assert.equal(frameAt(-3, 24, 194), 1);
  assert.equal(frameAt(40, 24, 194), 1);
  assert.equal(frameAt(42, 24, 194), 2);
  for (const refreshRate of [30, 60, 120, 144]) {
    assert.equal(frameAt((refreshRate * 2) * (1000 / refreshRate), 24, 194), 49);
  }
  assert.equal(frameAt(2500, 24, 194), 61);
  assert.equal(frameAt(60_000, 24, 194), 194);
});

const send = (state, ...types) => types.reduce((result, type) => transition(result, { type }), state);

test('holds the covered frame until committed route content signals readiness', () => {
  const holding = send(initialLifecycle, 'start', 'buffer', 'play', 'covered');
  assert.equal(holding.phase, 'waiting-for-app');
  assert.equal(holding.covered, true);
  const revealing = send(holding, 'ready');
  assert.equal(revealing.reason, 'coverage');
  assert.equal(send(revealing, 'covered', 'ready', 'finish', 'finish').phase, 'complete');
});

test('early readiness keeps playback running, including through buffering', () => {
  const state = send(initialLifecycle, 'ready', 'start', 'buffer', 'play', 'buffer', 'play');
  assert.equal(state.phase, 'playing');
  assert.equal(state.startedPlayback, true);
  assert.equal(send(state, 'covered').phase, 'revealing');
});

test('timeout and failed assets fail open and preserve readiness state', () => {
  for (const reason of ['asset', 'startup-timeout', 'stall', 'deadline']) {
    const holding = send(initialLifecycle, 'start', 'buffer', 'play', 'covered');
    const failed = transition(holding, { type: 'interrupt', reason });
    assert.equal(failed.phase, 'revealing');
    assert.equal(failed.appReady, false);
    assert.equal(failed.reason, reason);
    assert.equal(send(failed, 'finish').phase, 'failed');
  }
  const skipped = transition(send(initialLifecycle, 'start'), { type: 'interrupt', reason: 'skip' });
  assert.equal(send(skipped, 'finish', 'start').phase, 'skipped');
});

test('session, refresh and disabled playback policies', () => {
  assert.equal(shouldPlay('session', false), true);
  assert.equal(shouldPlay('session', true), false);
  assert.equal(shouldPlay('refresh', true), true);
  assert.equal(shouldPlay('never', false), false);
  const capabilities = { video: true, frames: true, frameBytes: manifest.variants.desktop.bytes, slow: false };
  assert.equal(chooseBackend('auto', capabilities), 'video');
  assert.equal(chooseBackend('frames', capabilities), 'frames');
  assert.equal(chooseBackend('auto', { ...capabilities, video: false }), 'frames');
  assert.equal(chooseBackend('auto', { ...capabilities, video: false, slow: true }), null);
});

test('frame requests remain bounded after failed, aborted and late decodes', async () => {
  const requests = new Map();
  const decode = (index, signal) => new Promise((resolve, reject) => requests.set(index, { signal, resolve, reject }));
  const buffer = new FrameBuffer(decode, 2, 5);
  let closed = 0;
  const frame = () => ({ close: () => closed++ });
  buffer.update(1, 12);
  assert.deepEqual([...requests.keys()], [1, 2]);
  requests.get(1).reject(new Error('404'));
  requests.get(2).resolve(frame());
  await setImmediate();
  assert.equal(buffer.missing(1), true);
  assert.equal(buffer.has(2), true);
  buffer.update(1, 12);
  assert.deepEqual([...requests.keys()], [1, 2, 3, 4]);
  buffer.update(9, 12);
  assert.equal(requests.get(3).signal.aborted, true);
  assert.equal(requests.get(4).signal.aborted, true);
  assert.equal(closed, 1);
  requests.get(3).resolve(frame());
  requests.get(4).reject(new Error('Aborted'));
  await setImmediate();
  assert.equal(closed, 2);
  buffer.update(9, 12);
  assert.equal(requests.has(9), true);
  buffer.dispose();
  assert.equal(requests.get(9).signal.aborted, true);
  requests.get(9).resolve(frame());
  await setImmediate();
  assert.equal(closed, 3);
});

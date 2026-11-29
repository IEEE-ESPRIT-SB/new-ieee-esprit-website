import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const dialog = page => page.locator('dialog.pegasus-loader');
const site = page => page.locator('.pegasus-site');
const video = page => dialog(page).locator('video');

// Keep acceptance tests independent of the existing third-party font CDN.
test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
});

async function dismissed(page) {
  await expect(dialog(page)).toHaveCount(0);
  await expect(site(page)).not.toHaveAttribute('inert', '');
  await expect(page.locator('html')).not.toHaveAttribute('data-pegasus-active', '');
  await expect(page.locator('html')).not.toHaveAttribute('data-pegasus-boot', '');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).overflowY)).not.toBe('hidden');
}

async function forceCanvas(page) {
  await page.route('**/loading/pegasus/manifest.json', async route => {
    const response = await route.fetch();
    const json = await response.json();
    for (const variant of Object.values(json.variants)) variant.bytes = 1000;
    await route.fulfill({ response, json });
  });
}

test('first visit reveals at coverage, frees media, and does not replay on navigation or reload', async ({ page }, testInfo) => {
  const requested = [];
  const hydratedErrors = [];
  page.on('request', request => {
    if (request.url().includes('/loading/pegasus/')) requested.push(new URL(request.url()).pathname);
  });
  page.on('pageerror', error => hydratedErrors.push(error.message));

  const evidence = process.env.PEGASUS_EVIDENCE_DIR;
  if (evidence) await mkdir(evidence, { recursive: true });
  const cdp = evidence ? await page.context().newCDPSession(page) : null;
  const fadeFrames = [];
  cdp?.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    fadeFrames.push({ data, time: metadata.timestamp * 1000 });
    void cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  async function capture(filename) {
    if (!cdp) return;
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(join(evidence, filename), Buffer.from(data, 'base64'));
  }
  await page.addInitScript(() => {
    new MutationObserver(() => {
      const loader = document.querySelector('.pegasus-loader');
      const media = loader?.querySelector('video[data-visible]');
      if (!media) return;
      if (!performance.getEntriesByName('pegasus-first-frame').length) performance.mark('pegasus-first-frame');
      if (loader.dataset.covered !== 'true' || window.pegasusPlaybackMetrics) return;
      const { totalVideoFrames, droppedVideoFrames } = media.getVideoPlaybackQuality();
      window.pegasusPlaybackMetrics = {
        firstFrameMs: performance.getEntriesByName('pegasus-first-frame')[0]?.startTime,
        mediaTime: media.currentTime,
        coverageAtMs: performance.timeOrigin + performance.now(),
        reason: loader.dataset.reason,
        totalVideoFrames,
        droppedVideoFrames,
      };
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-visible', 'data-covered'] });
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(dialog(page)).toHaveAttribute('data-phase', 'playing');
  await expect(site(page)).toHaveAttribute('inert', '');
  await expect(dialog(page).getByRole('button', { name: 'Skip intro' })).toBeFocused();
  const underlyingLink = page.getByRole('link', { name: 'Explore Events' });
  await underlyingLink.evaluate(link => link.focus());
  await expect(underlyingLink).not.toBeFocused();
  await expect(dialog(page).getByRole('button', { name: 'Skip intro' })).toBeFocused();

  for (const [time, filename] of [
    [0.15, '01-running.png'], [1.8, '02-acceleration.png'], [4.0, '03-takeoff.png'],
    [6.75, '04-close-flight.png'],
  ]) {
    if (!evidence) break;
    await page.waitForFunction(time => document.querySelector('.pegasus-loader video')?.currentTime >= time, time,
      { polling: 'raf' });
    await capture(filename);
  }

  if (cdp) await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });
  await page.waitForFunction(() => window.pegasusPlaybackMetrics, null, { polling: 'raf', timeout: 12_000 });
  await capture('05-feather-coverage.png');
  const metrics = await page.evaluate(() => window.pegasusPlaybackMetrics);
  expect(metrics.reason).toBe('coverage');
  expect(metrics.mediaTime).toBeGreaterThanOrEqual(8.03);
  await testInfo.attach('playback metrics', { body: JSON.stringify(metrics), contentType: 'application/json' });

  await dismissed(page);
  if (cdp) {
    await cdp.send('Page.stopScreencast');
    const midpoint = metrics.coverageAtMs + 175;
    const middle = fadeFrames.filter(frame => Math.abs(frame.time - midpoint) < 95)
      .sort((a, b) => Math.abs(a.time - midpoint) - Math.abs(b.time - midpoint))[0];
    expect(middle).toBeDefined();
    await writeFile(join(evidence, '06-reveal.jpg'), Buffer.from(middle.data, 'base64'));
  }
  await expect(page.locator('video')).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('link', { name: 'Explore Events' })).toBeVisible();
  await capture('07-website.png');
  expect(requested.some(url => url.endsWith('.mp4'))).toBe(true);
  expect(requested.some(url => url.includes('/frame-'))).toBe(false);

  const manifestRequests = () => requested.filter(url => url.endsWith('/manifest.json')).length;
  const documentStart = await page.evaluate(() => performance.timeOrigin);
  await page.getByRole('link', { name: 'Explore Events' }).click();
  await expect(page).toHaveURL(/\/events\/?$/);
  await expect(page.getByRole('heading', { name: 'Extraordinary Events' })).toBeVisible();
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(documentStart);
  await dismissed(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Extraordinary Events' })).toBeVisible();
  await dismissed(page);
  expect(manifestRequests()).toBe(1);
  expect(hydratedErrors).toEqual([]);
});

test('Escape dismisses the cinematic and restores scrolling and interaction', async ({ page }) => {
  await page.goto('/events/', { waitUntil: 'domcontentloaded' });
  await expect(dialog(page)).toBeVisible();
  await page.mouse.wheel(0, 700);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.press('Escape');
  await dismissed(page);
  await page.getByPlaceholder('Search events by title, description, or location...').fill('IEEE');
  await expect(page.getByPlaceholder('Search events by title, description, or location...')).toHaveValue('IEEE');
});

test('reduced motion starts without the overlay or a loader asset request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests = [];
  page.on('request', request => { if (request.url().includes('/loading/pegasus/')) requests.push(request.url()); });
  await page.goto('/', { waitUntil: 'load' });
  await dismissed(page);
  await expect(page.getByRole('link', { name: 'Explore Events' })).toBeVisible();
  expect(requests).toEqual([]);
});

test('portrait mobile covers the viewport and adapts on resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(dialog(page)).toHaveAttribute('data-phase', 'playing');
  expect(await video(page).boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });
  const evidence = process.env.PEGASUS_EVIDENCE_DIR;
  if (evidence) {
    await mkdir(evidence, { recursive: true });
    await page.screenshot({ path: join(evidence, '08-mobile.png') });
  }
  await page.setViewportSize({ width: 1800, height: 650 });
  expect(await video(page).boundingBox()).toEqual({ x: 0, y: 0, width: 1800, height: 650 });
  await expect(video(page)).toHaveCSS('object-fit', 'cover');
  await dialog(page).getByRole('button', { name: 'Skip intro' }).click();
  await dismissed(page);
});

test('data saver bypasses the cinematic before downloading assets', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' } });
  });
  const requests = [];
  page.on('request', request => { if (request.url().includes('/loading/pegasus/')) requests.push(request.url()); });
  await page.goto('/units/', { waitUntil: 'load' });
  await dismissed(page);
  await expect(page.getByRole('heading', { name: 'Chapters & Societies' })).toBeVisible();
  expect(requests).toEqual([]);
});

test('a slow media request fails open with a bounded delay', async ({ page }) => {
  await page.route('**/cinematic.mp4', async route => {
    await new Promise(resolve => setTimeout(resolve, 4500));
    await route.abort().catch(() => {});
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page)).toHaveAttribute('data-reason', /stall|startup-timeout/);
  await dismissed(page);
});

test('a missing intermediate frame skips ahead on canvas and still reveals on coverage', async ({ page }) => {
  await forceCanvas(page);
  const seen = [];
  page.on('request', request => { if (request.url().includes('/loading/pegasus/')) seen.push(request.url()); });
  await page.route('**/frame-0003.webp', route => route.fulfill({ status: 404 }));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const canvas = dialog(page).locator('canvas');
  await expect(canvas).toHaveAttribute('data-visible', '');
  await page.waitForFunction(() => Number(document.querySelector('.pegasus-loader canvas')?.dataset.frame) >= 8);
  await page.setViewportSize({ width: 476, height: 819 });
  expect(await canvas.boundingBox()).toEqual({ x: 0, y: 0, width: 476, height: 819 });
  await expect(dialog(page)).toHaveAttribute('data-reason', 'coverage', { timeout: 12_000 });
  await dismissed(page);
  expect(seen.filter(url => url.endsWith('frame-0003.webp'))).toHaveLength(1);
  expect(seen.some(url => url.endsWith('.mp4'))).toBe(false);
});

test('a failed manifest leaves the site interactive', async ({ page }) => {
  await page.route('**/loading/pegasus/manifest.json', route => route.fulfill({ status: 503 }));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(dialog(page)).toHaveAttribute('data-reason', 'asset');
  await dismissed(page);
  await expect(page.getByRole('link', { name: 'Explore Events' })).toBeVisible();
});

test('if application scripts fail before hydration, the independent bootstrap expires', async ({ page }) => {
  await page.route('**/_next/**/*.js*', route => route.abort());
  await page.goto('/events/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-pegasus-boot', '');
  await dismissed(page);
  await expect(page.getByRole('heading', { name: 'Extraordinary Events' })).toBeVisible();
  await expect(page.locator('.page-hero__inner > [style]').first()).toHaveCSS('opacity', '1');
});

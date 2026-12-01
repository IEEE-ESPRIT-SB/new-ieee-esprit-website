import { expect, test } from '@playwright/test';

const dialog = page => page.locator('dialog.pegasus-loader');
const site = page => page.locator('.pegasus-site');
const video = page => dialog(page).locator('video');

test.beforeEach(async ({ page }) => {
  // Keep acceptance tests independent of the existing third-party font CDN.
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

test('first visit reveals at coverage, then enters the site', async ({ page, request }) => {
  // Read the cover time from the published manifest (outside the page, so it is
  // not counted below) instead of hard-coding the current video's timing.
  const manifest = await (await request.get('/loading/pegasus/manifest.json')).json();
  const nearCoverage = manifest.wingCoverage.playbackSeconds - 0.05;
  const requested = [];
  const hydratedErrors = [];
  page.on('request', request => {
    if (request.url().includes('/loading/pegasus/')) requested.push(new URL(request.url()).pathname);
  });
  page.on('pageerror', error => hydratedErrors.push(error.message));

  await page.goto('/', { waitUntil: 'domcontentloaded' });

  await expect(dialog(page)).toHaveAttribute('data-phase', 'playing');
  await expect(site(page)).toHaveAttribute('inert', '');
  await expect(dialog(page)).toBeFocused();
  await expect(dialog(page).getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
  const viewport = page.viewportSize();
  expect(await dialog(page).boundingBox()).toEqual({ x: 0, y: 0, ...viewport });
  expect(await video(page).boundingBox()).toEqual({ x: 0, y: 0, ...viewport });

  const underlyingLink = page.getByRole('link', { name: 'Explore Events' });
  await underlyingLink.evaluate(link => link.focus());
  await expect(underlyingLink).not.toBeFocused();
  await expect(dialog(page)).toBeFocused();
  await expect(dialog(page).getByRole('button', { name: 'Skip intro' })).toHaveCount(0);

  await page.waitForFunction(
    seconds => Number(document.querySelector('dialog.pegasus-loader video')?.currentTime ?? 0) >= seconds,
    nearCoverage,
    { polling: 'raf', timeout: 12_000 },
  );
  await expect(dialog(page)).toHaveAttribute('data-reason', 'coverage');
  await dismissed(page);

  // The intro's own video must be released (other videos, e.g. the team
  // section's Reflective Card, are part of the page).
  await expect(page.locator('video.pegasus-loader__video')).toHaveCount(0);
  await expect(page.getByRole('main')).toBeFocused();
  expect(requested.some(url => url.endsWith('.mp4'))).toBe(true);
  expect(requested.some(url => url.includes('/frame-'))).toBe(false);

  const manifestRequests = () => requested.filter(url => url.endsWith('/manifest.json')).length;
  const beforeNavigation = manifestRequests();
  // One-page site: "Explore Events" scrolls to the events section.
  await underlyingLink.click();
  await expect(page).toHaveURL(/\/#events$/, { timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'From Workshops to the Big Stage' })).toBeInViewport({ timeout: 20_000 });
  await dismissed(page);
  expect(manifestRequests()).toBe(beforeNavigation);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'From Workshops to the Big Stage' })).toBeVisible({ timeout: 20_000 });
  await dismissed(page);
  expect(manifestRequests()).toBeLessThanOrEqual(beforeNavigation + 1);
  expect(hydratedErrors).toEqual([]);
});

test('Escape dismisses the cinematic and restores scrolling and interaction', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(dialog(page)).toBeVisible();
  await page.mouse.wheel(0, 700);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.press('Escape');
  await dismissed(page);
  await page.getByPlaceholder('Search events by title, description, or location').fill('IEEE');
  await expect(page.getByPlaceholder('Search events by title, description, or location')).toHaveValue('IEEE');
});

test('reduced motion starts without the overlay or an MP4 request', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const requests = [];
  page.on('request', request => {
    if (request.url().includes('/loading/pegasus/')) requests.push(new URL(request.url()).pathname);
  });

  await page.goto('/', { waitUntil: 'load' });

  await dismissed(page);
  await expect(page.getByRole('link', { name: 'Explore Events' })).toBeVisible();
  expect(requests.some(url => url.endsWith('.mp4'))).toBe(false);
  expect(requests.some(url => url.includes('/frame-'))).toBe(false);
});

test('portrait mobile covers the viewport and adapts on resize', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(dialog(page)).toHaveAttribute('data-phase', 'playing');
  expect(await dialog(page).boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });
  expect(await video(page).boundingBox()).toEqual({ x: 0, y: 0, width: 390, height: 844 });

  await page.setViewportSize({ width: 1800, height: 650 });
  expect(await dialog(page).boundingBox()).toEqual({ x: 0, y: 0, width: 1800, height: 650 });
  expect(await video(page).boundingBox()).toEqual({ x: 0, y: 0, width: 1800, height: 650 });
  await expect(video(page)).toHaveCSS('object-fit', 'cover');
  await page.keyboard.press('Escape');
  await dismissed(page);
});

test('data saver bypasses the cinematic before downloading video', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true, effectiveType: '4g' } });
  });
  const videos = [];
  page.on('request', request => {
    if (request.url().includes('/loading/pegasus/') && request.url().endsWith('.mp4')) videos.push(request.url());
  });

  await page.goto('/#units', { waitUntil: 'load' });

  await dismissed(page);
  await expect(page.getByRole('heading', { name: 'Six Chapters, Two Groups, One Branch' })).toBeVisible();
  expect(videos).toEqual([]);
});

test('a slow media request fails open with a bounded delay', async ({ page }) => {
  await page.route('**/cinematic.mp4', async route => {
    await new Promise(resolve => setTimeout(resolve, 4500));
    await route.abort().catch(() => {});
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });

  await expect(dialog(page)).toBeVisible();
  // A cold dev server can reload mid-test; either a failure reason or dismissal is fine.
  await expect.poll(async () => {
    const overlay = page.locator('dialog.pegasus-loader');
    if (await overlay.count() === 0) return 'dismissed';
    return (await overlay.getAttribute('data-reason')) ?? 'waiting';
  }, { timeout: 15_000 }).toMatch(/dismissed|stall|startup-timeout|asset|deadline/);
  await dismissed(page);
  await expect(page.getByRole('link', { name: 'Explore Events' })).toBeVisible();
});

test('a missing intermediate frame skips ahead on canvas and still reveals on coverage', async ({ page }) => {
  await forceCanvas(page);
  const seen = [];
  page.on('request', request => {
    if (request.url().includes('/loading/pegasus/')) seen.push(new URL(request.url()).pathname);
  });
  await page.route('**/frame-0003.webp', route => route.fulfill({ status: 404 }));

  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const canvas = dialog(page).locator('canvas');
  await expect(canvas).toHaveAttribute('data-visible', '');
  await page.waitForFunction(() => Number(document.querySelector('.pegasus-loader canvas')?.dataset.frame) >= 8);
  await page.setViewportSize({ width: 476, height: 819 });
  expect(await canvas.boundingBox()).toEqual({ x: 0, y: 0, width: 476, height: 819 });
  // The reveal window is short; poll every animation frame so the transient
  // coverage state is observed without extending the cinematic itself.
  await page.waitForFunction(
    () => document.querySelector('dialog.pegasus-loader')?.dataset.reason === 'coverage',
    null,
    { polling: 'raf', timeout: 12_000 },
  );
  await dismissed(page);
  expect(seen.filter(url => url.endsWith('frame-0003.webp'))).toHaveLength(1);
  expect(seen.filter(url => url.endsWith('.mp4'))).toHaveLength(0);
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

  await page.goto('/', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('html')).toHaveAttribute('data-pegasus-boot', '');
  await dismissed(page);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // Without JavaScript the entrance animations never run: content must still show.
  await expect(page.locator('.hero__content > [style]').first()).toHaveCSS('opacity', '1');
});

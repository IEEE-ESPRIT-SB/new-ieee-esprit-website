# Pegasus entrance

The Next.js 15 App Router root layout renders the site and mounts the client-side `PegasusLoader` once. A small inline script applies the first-paint cover for eligible visits. It expires independently after 2.4 seconds if hydration never takes over. The fullscreen dialog puts the artwork in the browser's top layer, locks scrolling, and makes the site inert while it is active. App Router navigations reuse the layout and never restart the intro. A separate persistent `PegasusBackdrop` layer inside `BackgroundFX` shows a static Pegasus still as the site background.

Each initial route calls `usePegasusReady()` when its content commits. The current routes use bundled data and swap-capable fonts. An asynchronous route can call `usePegasusReady(isReady)` from the component that owns its critical initial state. Asset failures, a startup or playback stall, and the overall deadline dismiss the overlay without setting the app-ready flag. The route remains responsible for its loading and error UI.

| Lifecycle | Behavior |
|---|---|
| Preparing → buffering | Fetch and validate the manifest, show the high-priority poster, and start the selected backend. |
| Playing | Video follows the browser media clock. Canvas selects frames from the monotonic animation clock and drops outdated frames. Both keep the artwork at cover size. |
| Waiting for app | The exact coverage frame stays visible until the initial route commits or the deadline expires. |
| Revealing → complete | The coverage image fades over the site for 350 ms. The dialog, scroll lock, inert state and media resources are released. The static background remains. |
| Revealing → skipped or failed | Skip, preference changes, visibility loss, navigation or failure dismiss the overlay. Focus returns to the previously focused control or the main content. |

## Source and generation

The original is the root file `202611292250.mp4`. FFprobe reported H.264 at 1280 × 720, 16:9, 30 FPS, 333 video frames, AAC stereo audio and a container duration of 11.189 seconds. The original is 5,418,038 bytes and its SHA-256 is recorded in the manifest.

| Source time | Footage |
|---|---|
| 0.000–0.766 s | Near-static opening, trimmed. The first usable source frame is index 21. |
| 0.766–3.8 s | Pegasus runs with its wings already extended and turns toward the viewer. |
| Approx. 3.8–5.3 s | Jump, airborne stride and strong downward wing strokes. |
| Approx. 5.3–8.33 s | Frontal flight closes in as loose feathers cross the foreground. |
| 8.333 s | Foreground wings begin sweeping across the lens. |
| 8.799333 s | First fully covered frame, source index 262 (263rd frame), verified at 1280 × 720. The prior frame still has a gap. |
| After 8.799333 s | Sustained feather hold followed by a return to black, trimmed. |

Install Node.js and FFmpeg/FFprobe with `libwebp` and `libx264`. Run `npm run generate:loader` for the supplied source. For a replacement, inspect the opening and wing sweep at source resolution and run:

```sh
npm run generate:loader -- path/to/video.mp4 FIRST_FRAME SWEEP_FRAME FULL_COVERAGE_FRAME
```

Use zero-based source frame indices from a square-pixel clip. Review the published manifest and rerun the browser suite after a replacement. The generator reads the source, stages silent assets under `public/loading/pegasus`, publishes the manifest after its referenced files are in place, and removes the previous generated set. The build serves the published files directly.

The schema-1 manifest stores the source hash and dimensions, original timestamps and frame numbers, coverage time on the playback clock, FPS, frame count, poster, WebP URL patterns, and video dimensions and encoded bytes. Frame filenames are one-based and zero-padded. Both sequences end on the verified source frame. The clip reaches coverage at 8.033333 seconds and has a short encoded hold so browsers without a video-frame callback can use native completion. The discrete 24 FPS sequence reaches frame 194 at about 8.042 seconds.

## Delivery and performance

| Asset | Encoded size | Notes |
|---|---:|---|
| Source MP4 | 5,418,038 B | 1280 × 720, 333 frames, includes AAC |
| Optimized MP4 | 1,395,526 B | 960 × 540, H.264 CRF 25, fast-start, 30 FPS, silent |
| 720p MP4 comparison | 2,636,168 B | H.264 CRF 23, 1280 × 720, temporary encode |
| 960 px WebM comparison | 2,039,000 B | VP9 CRF 31, 960 × 540, temporary encode |
| 720p WebM comparison | 2,748,553 B | VP9 CRF 31, 1280 × 720, temporary encode |
| Desktop WebP | 8,429,328 B | 194 frames at 1280 × 720, mean 43,450 B |
| Mobile WebP | 4,909,014 B | 194 frames at 800 × 450, mean 25,304 B |
| Poster WebP | 26,798 B | 640 × 360 |
| Published asset set | 14,761,910 B | Includes both selectable frame sets, MP4, poster and manifest |

The 960 px evaluation yielded 4.38 MB at 18 FPS, 5.89 MB at 24 FPS, and 7.34 MB at 30 FPS using WebP quality 70. At 18 FPS, the fast wing strokes had fewer intermediate poses. The 24 FPS Canvas version uses two resolutions and lower transfer than the 30 FPS sequence. The optimized MP4 is smaller than either complete WebP set and is the automatic choice for this source. A visit requests one backend plus the poster and manifest. Data Saver and 2G bypass all three. The frame path uses WebP to match the repository's static-export image guard.

The default media request set totals 1.42 MB including the poster and manifest. In a single headless Chrome 157 comparison at 1440 × 900 against the local production export, with the third-party font stylesheet stubbed, the first playback frame appeared about 308 ms after navigation for MP4 and 287 ms for Canvas. The poster responses finished at 244 ms and 192 ms respectively. MP4 displayed 245 frames with one dropped frame, and Canvas drew all 194 frames. Both reached the wipe about 8.3 seconds after navigation. These are local measurements, with transfer and decode timing dependent on the device and connection.

Estimated Canvas residency is at most nine decoded RGBA images, about 33.2 MB for desktop or 13.0 MB for mobile, plus up to 6 MB for the canvas backing store. In-flight decoders and browser caches have their own overhead. A 960 × 540 YUV 4:2:0 video surface is about 0.78 MB, with the native decoder's pool and GPU allocations managed by the browser.

## Settings

Update `src/components/pegasus-loader/policy.ts` and rebuild.

| Setting | Default | Effect |
|---|---:|---|
| `enabled` | `true` | Set false to disable the entrance. |
| `backend` | `auto` | Choose `auto`, `frames`, or `video`. Unsupported backends can use the supported alternative before loading media. |
| `frequency` | `session` | `session` plays once per tab session, `refresh` plays on eligible document loads, and `never` disables it. When storage is unavailable, the site still suppresses repeats within the current document. |
| `skip` | `true` | Shows the Skip intro button and enables Escape. |
| `respectReducedMotion` | `true` | Bypasses playback for visitors who request reduced motion and dismisses an active intro when the preference changes. |
| `mobileBreakpoint` | `760` | Chooses the mobile Canvas sequence at or below this CSS viewport width. The selected set stays fixed through resize. |
| `portraitFocus` | `0.58` | Shifts the portrait crop horizontally to keep the Pegasus face in view during the opening. |
| `initialBuffer` | `4` | Number of initial frame positions to resolve before the clock starts. Keep it within the look-ahead capacity. |
| `concurrency` | `3` | Maximum simultaneous Canvas fetch/decode jobs. |
| `decodedFrames` | `9` | Maximum resident Canvas frame images, including the displayed frame. |
| `canvasMaxPixels`, `canvasMaxDpr` | `1500000`, `1.5` | Caps the Canvas backing store and device pixel ratio. |
| `frameBudgetBytes` | `1500000` | Allows automatic Canvas selection on a suitable connection if its complete variant is under budget. |
| `bootstrapMs` | `2400` | Removes the first-paint cover if React has yet to take over. |
| `startupMs` | `3200` | Gives the manifest and first playback frame a bounded startup window after hydration. |
| `stallMs` | `1450` | Dismisses playback after a sustained failure to advance. |
| `maxWaitMs` | `13000` | Caps total overlay time after takeover, including any wait on the route. |
| `revealMs` | `350` | Opacity fade time. Navigation, hiding the tab and a live change to reduced motion dismiss immediately. |

The artwork is decorative and silent. The skip button receives keyboard focus, has a 44 px target and a visible focus ring. The dialog announces app readiness only while the final frame is held. Portrait and ultrawide viewports crop the 16:9 artwork without stretching. The portrait crop favors the horse’s starting position. The final feather image covers every source edge, so all crops retain the wipe. The persistent background uses a low-opacity still of the same artwork with additional veils so page text stays readable.

## Verification and deployment

Run `npm run lint`, `npm run typecheck`, `npm run test:loader`, and `npm run build`. Install Chromium with `npx playwright install chromium` and run `npm run test:loader:browser`. The suite starts the dev server by default. Set `PEGASUS_TEST_URL` for a separately served production export and `PEGASUS_EVIDENCE_DIR` to save the seven desktop stages and a portrait screenshot.

The current deployment exports to `dist/` and copies `public/` to Apache via FTP. Deploy the manifest and referenced media together. Serve MP4 with `video/mp4` and byte-range support, and permit the small inline bootstrap if adding a CSP. The fingerprinted media directory can be cached long term, while the manifest should revalidate. FFmpeg is needed only to regenerate assets. A physical handset and the live Apache transfer path should be checked when publishing.

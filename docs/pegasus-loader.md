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

The source is `intro-source.mp4` in the project root. At 35 MB it is kept out of git (see `.gitignore`); keep a copy safe, because regenerating the assets needs it. FFprobe reports H.264 at 3836 × 2160, square pixels, 24 FPS, 141 video frames, no audio and a duration of 5.875 seconds. The original is 35,462,620 bytes and its SHA-256 is recorded in the manifest and in the generator.

| Source frames | Footage |
|---|---|
| 0 | Usable from the first frame: a crystal Pegasus with spread wings in a starry sky. Nothing is trimmed at the start. |
| 0–104 | The Pegasus flies across the frame and banks. |
| 104–127 | It turns and closes in on the camera. |
| 128 (5.333 s) | The body begins sweeping across the lens (recorded as the sweep frame). |
| 137 (5.708 s) | The only fully covered frame: no sky in any corner, measured at 960 px. Frame 136 still shows sky top-right. |
| 138–140 | The wings pass and the sky reappears, trimmed. |

Install Node.js and FFmpeg/FFprobe with `libwebp` and `libx264` (on Windows: `winget install Gyan.FFmpeg`). Run `npm run generate:loader` for the supplied source. For a replacement, inspect the opening and the coverage moment at source resolution (measure the dark-sky share per frame, including the corners, because portrait and ultrawide crops expose different edges) and run:

```sh
npm run generate:loader -- path/to/video.mp4 FIRST_FRAME SWEEP_FRAME FULL_COVERAGE_FRAME
```

Use zero-based source frame indices from a square-pixel clip, then update `defaultSource`, `verifiedSource` and `verifiedFrames` at the top of the generator so the plain command reproduces the result. Review the published manifest and rerun the browser suite after a replacement; it reads the coverage time from the manifest, so it needs no edits. The generator reads the source, stages silent assets under `public/loading/pegasus`, publishes the manifest after its referenced files are in place, and removes the previous generated set. The build serves the published files directly.

The schema-1 manifest stores the source hash and dimensions, original timestamps and frame numbers, coverage time on the playback clock, FPS, frame count, poster, WebP URL patterns, and video dimensions and encoded bytes. Frame filenames are one-based and zero-padded. Both sequences end on the verified source frame. The clip reaches coverage at 5.708333 seconds (frame 138 of the 24 FPS sequence) and has a short encoded hold so browsers without a video-frame callback can use native completion.

## Delivery and performance

| Asset | Encoded size | Notes |
|---|---:|---|
| Source MP4 | 35,462,620 B | 3836 × 2160, 141 frames, not deployed |
| Optimized MP4 | 1,298,788 B | 960 × 540, H.264 CRF 25, fast-start, 24 FPS, silent |
| Desktop WebP | 7,495,212 B | 138 frames at 1280 × 720 |
| Mobile WebP | 4,056,470 B | 138 frames at 800 × 450 |
| Poster WebP | 37,530 B | 640 × 360, also the site-wide background still |

The optimized MP4 is far smaller than either WebP set and is the automatic choice for this source (both sets exceed the 1.5 MB Canvas budget). A visit requests one backend plus the poster and manifest, about 1.34 MB by default. Data Saver and 2G bypass all three. The frame path uses WebP to match the repository's static-export image guard.

Measured locally against the production export in headless Edge at 1440 × 900: playback started about 0.6 seconds after the dialog mounted, the video reached the coverage frame at a media time of 5.70 seconds, the overlay switched to the coverage reveal at that point and was removed about 0.3 seconds later. Portrait (390 × 844) keeps the head and body in frame throughout with the default `portraitFocus` of 0.58. These are single local runs; transfer and decode timing depend on the device and connection.

Estimated Canvas residency is at most nine decoded RGBA images, about 33.2 MB for desktop or 13.0 MB for mobile, plus up to 6 MB for the canvas backing store. In-flight decoders and browser caches have their own overhead. A 960 × 540 YUV 4:2:0 video surface is about 0.78 MB, with the native decoder's pool and GPU allocations managed by the browser.

## Settings

Update `src/components/pegasus-loader/policy.ts` and rebuild.

| Setting | Default | Effect |
|---|---:|---|
| `enabled` | `true` | Set false to disable the entrance. |
| `backend` | `auto` | Choose `auto`, `frames`, or `video`. Unsupported backends can use the supported alternative before loading media. |
| `frequency` | `session` | `session` plays once per tab session, `refresh` plays on eligible document loads, and `never` disables it. When storage is unavailable, the site still suppresses repeats within the current document. |
| `skip` | `true` | Enables Escape to dismiss the intro. |
| `skipButton` | `false` | Shows a visible "Skip intro" button (requires `skip`). Off: the dialog itself takes focus so Escape still works. |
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

The artwork is decorative and silent. The dialog takes keyboard focus on open so Escape dismisses it; when `skipButton` is on, the button receives focus instead and has a 44 px target and a visible focus ring. The dialog announces app readiness only while the final frame is held. Portrait and ultrawide viewports crop the 16:9 artwork without stretching. The portrait crop favors the horse’s starting position. The final covered frame (source 137) has no sky at any edge, so every crop retains the wipe. The persistent background uses a low-opacity still of the same artwork with additional veils so page text stays readable.

## Verification and deployment

Run `npm run lint`, `npm run typecheck`, `npm run test:loader`, and `npm run build`. Install Chromium with `npx playwright install chromium` and run `npm run test:loader:browser`. The suite starts the dev server by default. Set `PEGASUS_TEST_URL` for a separately served production export and `PEGASUS_EVIDENCE_DIR` to save the seven desktop stages and a portrait screenshot.

The current deployment exports to `dist/` and copies `public/` to Apache via FTP. Deploy the manifest and referenced media together. Serve MP4 with `video/mp4` and byte-range support, and permit the small inline bootstrap if adding a CSP. The fingerprinted media directory can be cached long term, while the manifest should revalidate. FFmpeg is needed only to regenerate assets. A physical handset and the live Apache transfer path should be checked when publishing.

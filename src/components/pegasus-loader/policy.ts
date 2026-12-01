export type Frequency = 'session' | 'refresh' | 'never';
export type Backend = 'auto' | 'frames' | 'video';

export const settings = {
  enabled: true,
  backend: 'auto' as Backend,
  frequency: 'session' as Frequency,
  skip: true,          // Escape dismisses the intro (kept for keyboard users).
  skipButton: false,   // No visible "Skip intro" button; Escape still works.
  respectReducedMotion: true,
  mobileBreakpoint: 760,
  portraitFocus: 0.58,
  initialBuffer: 4,
  concurrency: 3,
  decodedFrames: 9,
  canvasMaxPixels: 1_500_000,
  canvasMaxDpr: 1.5,
  frameBudgetBytes: 1_500_000,
  bootstrapMs: 2400,
  startupMs: 3200,
  stallMs: 1450,
  maxWaitMs: 13_000,
  revealMs: 350,
};

const storageKey = 'ieee-pegasus-entrance-v1';
export const bootAttribute = 'data-pegasus-boot';
export const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

export function shouldPlay(frequency: Frequency, seen: boolean) {
  return frequency === 'refresh' || (frequency === 'session' && !seen);
}

// The small head script prevents a first-paint flash and expires independently of React.
export const bootstrapScript = !settings.enabled || settings.frequency === 'never' ? '' : `(() => {
  if (${settings.respectReducedMotion} && matchMedia(${JSON.stringify(reducedMotionQuery)}).matches) return;
  const connection = navigator.connection;
  if (connection && (connection.saveData || ['slow-2g', '2g'].includes(connection.effectiveType))) return;
  if (document.visibilityState === 'hidden') return;
  let seen = false;
  try { seen = sessionStorage.getItem(${JSON.stringify(storageKey)}) === '1'; } catch {}
  if (${!shouldPlay(settings.frequency, true)} && seen) return;
  const root = document.documentElement;
  root.setAttribute(${JSON.stringify(bootAttribute)}, '');
  addEventListener('pagehide', () => root.removeAttribute(${JSON.stringify(bootAttribute)}), { once: true });
  setTimeout(() => root.removeAttribute(${JSON.stringify(bootAttribute)}), ${settings.bootstrapMs});
})();`;

export function markPlayed() {
  if (settings.frequency === 'session') {
    try { sessionStorage.setItem(storageKey, '1'); } catch {}
  }
}

export function chooseBackend(
  preference: Backend,
  capabilities: { video: boolean; frames: boolean; frameBytes: number; slow: boolean },
): 'video' | 'frames' | null {
  const { video, frames, frameBytes, slow } = capabilities;
  const preferFrames = preference === 'frames' || (preference === 'auto' && !slow && frameBytes <= settings.frameBudgetBytes);
  if (preferFrames && frames) return 'frames';
  if (video) return 'video';
  return frames && !slow ? 'frames' : null;
}

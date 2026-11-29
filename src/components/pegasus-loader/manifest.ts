export const manifestUrl = '/loading/pegasus/manifest.json';

type SourceFrame = { sourceIndex: number; sourceTimestamp: number };
export type FrameVariant = { width: number; height: number; frameUrlPattern: string; bytes: number };

export type AnimationManifest = {
  schemaVersion: 1;
  source: { filename: string; sha256: string; width: number; height: number };
  durationSeconds: number;
  fps: number;
  frameCount: number;
  firstUsableFrame: SourceFrame;
  lastUsableFrame: SourceFrame;
  wingSweepSourceTimestamp: number;
  wingCoverage: { sourceTimestamp: number; playbackSeconds: number; frame: number };
  poster: { url: string; bytes: number };
  variants: Record<'desktop' | 'mobile', FrameVariant>;
  video: { url: string; mime: 'video/mp4'; width: number; height: number; durationSeconds: number; bytes: number };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function numberIn(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function integerIn(value: unknown, min: number, max: number): value is number {
  return numberIn(value, min, max) && Number.isInteger(value);
}

function dimensions(value: Record<string, unknown>) {
  return integerIn(value.width, 2, 8192) && integerIn(value.height, 2, 8192);
}

function sourceFrame(value: unknown): value is SourceFrame {
  return isRecord(value) && integerIn(value.sourceIndex, 0, 1e7) && numberIn(value.sourceTimestamp, 0, 86400);
}

function asset(value: unknown, suffix: string): value is string {
  return typeof value === 'string' && /^\/loading\/pegasus\/[a-f0-9]{16}\//.test(value)
    && value.split('/').slice(4).join('/') === suffix;
}

function variant(value: unknown, name: string) {
  return isRecord(value) && dimensions(value) && integerIn(value.bytes, 1, 100e6)
    && asset(value.frameUrlPattern, `${name}/frame-{index}.webp`);
}

export function isManifest(value: unknown): value is AnimationManifest {
  if (!isRecord(value) || value.schemaVersion !== 1) return false;

  const { source, durationSeconds, fps, frameCount, firstUsableFrame, lastUsableFrame, wingSweepSourceTimestamp,
    wingCoverage, poster, variants, video } = value;

  return isRecord(source) && dimensions(source) && typeof source.filename === 'string'
    && typeof source.sha256 === 'string' && /^[a-f0-9]{64}$/.test(source.sha256)
    && numberIn(durationSeconds, 0.1, 30) && integerIn(fps, 1, 60)
    && frameCount === Math.ceil(durationSeconds * fps) + 1
    && sourceFrame(firstUsableFrame) && sourceFrame(lastUsableFrame)
    && firstUsableFrame.sourceIndex < lastUsableFrame.sourceIndex
    && numberIn(wingSweepSourceTimestamp, firstUsableFrame.sourceTimestamp, lastUsableFrame.sourceTimestamp)
    && Math.abs(lastUsableFrame.sourceTimestamp - firstUsableFrame.sourceTimestamp - durationSeconds) < 0.001
    && isRecord(wingCoverage) && wingCoverage.frame === frameCount
    && wingCoverage.sourceTimestamp === lastUsableFrame.sourceTimestamp && wingCoverage.playbackSeconds === durationSeconds
    && isRecord(poster) && asset(poster.url, 'poster.webp') && integerIn(poster.bytes, 1, 2e6)
    && isRecord(variants) && variant(variants.desktop, 'desktop') && variant(variants.mobile, 'mobile')
    && isRecord(video) && dimensions(video) && video.mime === 'video/mp4' && asset(video.url, 'cinematic.mp4')
    && numberIn(video.durationSeconds, durationSeconds, durationSeconds + 1) && integerIn(video.bytes, 1, 25e6);
}

export function frameAt(elapsedMs: number, fps: number, coverageFrame: number) {
  return Math.min(coverageFrame, 1 + Math.floor(Math.max(0, elapsedMs) * fps / 1000));
}

export function frameUrl(variant: FrameVariant, index: number) {
  return variant.frameUrlPattern.replace('{index}', String(index).padStart(4, '0'));
}

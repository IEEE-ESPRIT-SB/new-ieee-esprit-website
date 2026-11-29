export type Phase = 'idle' | 'preparing' | 'buffering' | 'playing' | 'waiting-for-app'
  | 'revealing' | 'complete' | 'skipped' | 'failed';

type Failure = 'asset' | 'startup-timeout' | 'stall' | 'deadline';
type Interruption = Failure | 'skip' | 'navigation' | 'hidden' | 'reduced-motion';
type Reason = 'coverage' | Interruption;

export type Lifecycle = { phase: Phase; appReady: boolean; startedPlayback: boolean; covered: boolean; reason?: Reason };
export type LoaderEvent =
  | { type: 'start' | 'buffer' | 'play' | 'ready' | 'covered' | 'finish' }
  | { type: 'interrupt'; reason: Interruption };

export const initialLifecycle: Lifecycle = { phase: 'idle', appReady: false, startedPlayback: false, covered: false };

export function active(phase: Phase) {
  return ['preparing', 'buffering', 'playing', 'waiting-for-app', 'revealing'].includes(phase);
}

export function transition(state: Lifecycle, event: LoaderEvent): Lifecycle {
  switch (event.type) {
    case 'start':
      return state.phase === 'idle' ? { ...state, phase: 'preparing' } : state;
    case 'buffer':
      return state.phase === 'preparing' || state.phase === 'playing' ? { ...state, phase: 'buffering' } : state;
    case 'play':
      return state.phase === 'buffering' ? { ...state, phase: 'playing', startedPlayback: true } : state;
    case 'ready':
      if (state.appReady) return state;
      return state.phase === 'waiting-for-app'
        ? { ...state, appReady: true, phase: 'revealing', reason: 'coverage' }
        : { ...state, appReady: true };
    case 'covered':
      if (state.phase !== 'playing' && state.phase !== 'buffering') return state;
      return state.appReady
        ? { ...state, covered: true, phase: 'revealing', reason: 'coverage' }
        : { ...state, covered: true, phase: 'waiting-for-app' };
    case 'interrupt':
      return active(state.phase) && state.phase !== 'revealing'
        ? { ...state, phase: 'revealing', reason: event.reason }
        : state;
    case 'finish':
      if (state.phase !== 'revealing') return state;
      if (state.reason === 'coverage') return { ...state, phase: 'complete' };
      if (['skip', 'navigation', 'hidden', 'reduced-motion'].includes(state.reason ?? '')) return { ...state, phase: 'skipped' };
      return { ...state, phase: 'failed' };
  }
}

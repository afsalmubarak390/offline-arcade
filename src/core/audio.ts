import type { AudioEngine, SoundPreset } from './types';

interface ToneStep {
  freq: number;
  endFreq?: number;
  duration: number;
  type: OscillatorType;
  gain: number;
  delay?: number;
}

const PRESET_PATTERNS: Record<SoundPreset, ToneStep[]> = {
  tap: [{ freq: 520, endFreq: 380, duration: 0.055, type: 'sine', gain: 0.14 }],
  click: [{ freq: 680, endFreq: 460, duration: 0.045, type: 'triangle', gain: 0.12 }],
  select: [{ freq: 620, endFreq: 760, duration: 0.065, type: 'sine', gain: 0.13 }],
  move: [{ freq: 340, endFreq: 420, duration: 0.065, type: 'triangle', gain: 0.11 }],
  swap: [
    { freq: 440, endFreq: 560, duration: 0.06, type: 'sine', gain: 0.11 },
    { freq: 580, endFreq: 460, duration: 0.06, type: 'sine', gain: 0.1, delay: 0.05 },
  ],
  place: [{ freq: 240, endFreq: 160, duration: 0.075, type: 'triangle', gain: 0.16 }],
  merge: [
    { freq: 523.25, duration: 0.08, type: 'triangle', gain: 0.14 },
    { freq: 659.25, duration: 0.11, type: 'sine', gain: 0.14, delay: 0.055 },
  ],
  clear: [
    { freq: 523.25, duration: 0.08, type: 'triangle', gain: 0.13 },
    { freq: 659.25, duration: 0.08, type: 'triangle', gain: 0.13, delay: 0.05 },
    { freq: 783.99, duration: 0.14, type: 'sine', gain: 0.15, delay: 0.1 },
  ],
  score: [
    { freq: 587.33, duration: 0.07, type: 'sine', gain: 0.13 },
    { freq: 880, duration: 0.11, type: 'sine', gain: 0.13, delay: 0.055 },
  ],
  combo: [
    { freq: 523.25, duration: 0.07, type: 'triangle', gain: 0.12 },
    { freq: 659.25, duration: 0.07, type: 'triangle', gain: 0.13, delay: 0.05 },
    { freq: 783.99, duration: 0.08, type: 'triangle', gain: 0.14, delay: 0.1 },
    { freq: 1046.5, duration: 0.18, type: 'sine', gain: 0.15, delay: 0.15 },
  ],
  card: [{ freq: 1100, endFreq: 380, duration: 0.045, type: 'triangle', gain: 0.09 }],
  dice: [
    { freq: 320, duration: 0.035, type: 'square', gain: 0.05 },
    { freq: 440, duration: 0.035, type: 'square', gain: 0.05, delay: 0.045 },
    { freq: 290, duration: 0.04, type: 'square', gain: 0.06, delay: 0.09 },
  ],
  bounce: [{ freq: 280, endFreq: 520, duration: 0.07, type: 'sine', gain: 0.13 }],
  capture: [
    { freq: 392, endFreq: 196, duration: 0.11, type: 'sawtooth', gain: 0.09 },
  ],
  invalid: [
    { freq: 185, endFreq: 150, duration: 0.09, type: 'sawtooth', gain: 0.08 },
    { freq: 160, endFreq: 130, duration: 0.1, type: 'sawtooth', gain: 0.08, delay: 0.09 },
  ],
  error: [{ freq: 170, endFreq: 120, duration: 0.16, type: 'sawtooth', gain: 0.09 }],
  hint: [
    { freq: 783.99, duration: 0.09, type: 'sine', gain: 0.1 },
    { freq: 1046.5, duration: 0.14, type: 'sine', gain: 0.11, delay: 0.07 },
  ],
  win: [
    { freq: 523.25, duration: 0.11, type: 'triangle', gain: 0.14 },
    { freq: 659.25, duration: 0.11, type: 'triangle', gain: 0.14, delay: 0.09 },
    { freq: 783.99, duration: 0.12, type: 'triangle', gain: 0.14, delay: 0.18 },
    { freq: 1046.5, duration: 0.28, type: 'sine', gain: 0.16, delay: 0.28 },
  ],
  lose: [
    { freq: 392, duration: 0.16, type: 'triangle', gain: 0.12 },
    { freq: 349.23, duration: 0.16, type: 'triangle', gain: 0.11, delay: 0.14 },
    { freq: 293.66, duration: 0.26, type: 'sine', gain: 0.11, delay: 0.28 },
  ],
  gameover: [
    { freq: 330, duration: 0.14, type: 'triangle', gain: 0.12 },
    { freq: 261.63, duration: 0.28, type: 'sine', gain: 0.12, delay: 0.12 },
  ],
  draw: [
    { freq: 440, duration: 0.12, type: 'triangle', gain: 0.11 },
    { freq: 440, duration: 0.18, type: 'sine', gain: 0.11, delay: 0.14 },
  ],
  levelup: [
    { freq: 440, duration: 0.08, type: 'triangle', gain: 0.12 },
    { freq: 554.37, duration: 0.08, type: 'triangle', gain: 0.12, delay: 0.07 },
    { freq: 659.25, duration: 0.09, type: 'triangle', gain: 0.13, delay: 0.14 },
    { freq: 880, duration: 0.24, type: 'sine', gain: 0.15, delay: 0.22 },
  ],
};

// Gentle C-major pentatonic frequencies for ambient background loop
const AMBIENT_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 392.0, 329.63];
const PRESET_COOLDOWN_MS = 35;
const AMBIENT_INTERVAL_MS = 1600;

export function createAudioEngine(initialSoundEnabled = true, initialMusicEnabled = false): AudioEngine {
  let enabled = initialSoundEnabled;
  let musicEnabled = initialMusicEnabled;
  let musicPaused = false;
  let ctx: AudioContext | null = null;
  let musicTimer: ReturnType<typeof setInterval> | null = null;
  let musicStep = 0;
  const lastPlayedAt = new Map<SoundPreset, number>();

  function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (ctx) return ctx;
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      return ctx;
    } catch {
      return null;
    }
  }

  function unlock(): void {
    const audioCtx = getAudioContext();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
  }

  function scheduleTone(step: ToneStep): void {
    const audioCtx = getAudioContext();
    if (!audioCtx) return;
    try {
      const now = audioCtx.currentTime;
      const start = now + (step.delay ?? 0);
      const end = start + Math.max(0.02, step.duration);

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = step.type;
      osc.frequency.setValueAtTime(step.freq, start);
      if (step.endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, step.endFreq), end);
      }

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(Math.max(0.0005, step.gain), start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(start);
      osc.stop(end + 0.02);
    } catch {
      // Audio playback must never break gameplay
    }
  }

  function play(preset: SoundPreset): void {
    if (!enabled) return;
    const nowMs = Date.now();
    const prev = lastPlayedAt.get(preset) ?? 0;
    if (nowMs - prev < PRESET_COOLDOWN_MS) return;
    lastPlayedAt.set(preset, nowMs);

    unlock();
    const steps = PRESET_PATTERNS[preset];
    for (const step of steps) {
      scheduleTone(step);
    }
  }

  function playTone(
    frequencyHz: number,
    durationSec = 0.25,
    type: OscillatorType = 'sine',
    volume = 0.16
  ): void {
    if (!enabled) return;
    unlock();
    scheduleTone({
      freq: Math.max(60, Math.min(4000, frequencyHz)),
      duration: Math.max(0.03, Math.min(2, durationSec)),
      type,
      gain: Math.max(0.01, Math.min(0.4, volume)),
    });
  }

  function stopMusicLoop(): void {
    if (musicTimer !== null) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function isDocHidden(): boolean {
    return typeof document !== 'undefined' && document.visibilityState === 'hidden';
  }

  function tickMusic(): void {
    if (!musicEnabled || musicPaused || isDocHidden()) return;
    const audioCtx = getAudioContext();
    if (!audioCtx || audioCtx.state !== 'running') return;
    const freq = AMBIENT_NOTES[musicStep % AMBIENT_NOTES.length];
    musicStep++;
    scheduleTone({
      freq,
      duration: 1.15,
      type: 'sine',
      gain: 0.032,
    });
  }

  function startMusic(): void {
    if (!musicEnabled || musicPaused || isDocHidden()) {
      stopMusicLoop();
      return;
    }
    if (musicTimer !== null) return;
    musicTimer = setInterval(tickMusic, AMBIENT_INTERVAL_MS);
  }

  function stopMusic(): void {
    stopMusicLoop();
  }

  function setMusicPaused(paused: boolean): void {
    musicPaused = paused;
    if (paused) {
      stopMusicLoop();
    } else if (musicEnabled) {
      startMusic();
    }
  }

  function setEnabled(next: boolean): void {
    enabled = next;
  }

  function setMusicEnabled(next: boolean): void {
    musicEnabled = next;
    if (next && !musicPaused && !isDocHidden()) {
      unlock();
      startMusic();
    } else {
      stopMusicLoop();
    }
  }

  const handleVisibilityChange = (): void => {
    if (isDocHidden()) {
      stopMusicLoop();
    } else if (musicEnabled && !musicPaused) {
      startMusic();
    }
  };

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  function dispose(): void {
    stopMusicLoop();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (ctx) {
      const current = ctx;
      ctx = null;
      void current.close().catch(() => {});
    }
  }

  return {
    isEnabled: () => enabled,
    setEnabled,
    setMusicEnabled,
    isMusicEnabled: () => musicEnabled,
    unlock,
    play,
    playTone,
    setMusicPaused,
    startMusic,
    stopMusic,
    dispose,
  };
}

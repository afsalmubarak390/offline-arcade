import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAudioEngine } from '../audio';
import { createHapticsEngine } from '../haptics';

class MockAudioContext {
  state: AudioContextState = 'running';
  currentTime = 0;
  destination = {};
  oscillatorCount = 0;

  resume = vi.fn().mockResolvedValue(undefined);
  close = vi.fn().mockResolvedValue(undefined);

  createOscillator() {
    this.oscillatorCount++;
    return {
      type: 'sine' as OscillatorType,
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
  }

  createGain() {
    return {
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
  }
}

describe('audio & haptics', () => {
  let mockCtxInstance: MockAudioContext;

  beforeEach(() => {
    vi.useFakeTimers();
    mockCtxInstance = new MockAudioContext();
    vi.stubGlobal(
      'AudioContext',
      vi.fn(function () {
        return mockCtxInstance;
      })
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
  });

  it('respects dynamic mute gate and 35ms cooldown in audio engine', () => {
    const audio = createAudioEngine(true, false);
    audio.play('tap');
    expect(mockCtxInstance.oscillatorCount).toBe(1);

    // Within 35ms cooldown -> suppressed
    vi.advanceTimersByTime(20);
    audio.play('tap');
    expect(mockCtxInstance.oscillatorCount).toBe(1);

    // Past cooldown -> plays
    vi.advanceTimersByTime(25);
    audio.play('tap');
    expect(mockCtxInstance.oscillatorCount).toBe(2);

    // Mute gate blocks SFX
    audio.setEnabled(false);
    vi.advanceTimersByTime(100);
    audio.play('win');
    audio.playTone(440, 0.2);
    expect(mockCtxInstance.oscillatorCount).toBe(2);

    // Re-enabling works
    audio.setEnabled(true);
    audio.playTone(440, 0.2);
    expect(mockCtxInstance.oscillatorCount).toBe(3);

    audio.dispose();
    expect(mockCtxInstance.close).toHaveBeenCalledTimes(1);
  });

  it('pauses ambient music loop when paused or document is hidden', () => {
    const audio = createAudioEngine(true, false);
    audio.setMusicEnabled(true);

    vi.advanceTimersByTime(1700);
    const countAfterFirstBeat = mockCtxInstance.oscillatorCount;
    expect(countAfterFirstBeat).toBe(1);

    // Pause stops ticks
    audio.setMusicPaused(true);
    vi.advanceTimersByTime(5000);
    expect(mockCtxInstance.oscillatorCount).toBe(countAfterFirstBeat);

    // Resume restarts ticks
    audio.setMusicPaused(false);
    vi.advanceTimersByTime(1700);
    expect(mockCtxInstance.oscillatorCount).toBe(countAfterFirstBeat + 1);

    // Hidden visibility pauses ticks
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
    const countWhenHidden = mockCtxInstance.oscillatorCount;
    vi.advanceTimersByTime(5000);
    expect(mockCtxInstance.oscillatorCount).toBe(countWhenHidden);

    audio.dispose();
  });

  it('respects haptics mute gate and calls navigator.vibrate safely', () => {
    const vibrateMock = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: vibrateMock,
    });

    const haptics = createHapticsEngine(true);
    expect(haptics.isSupported()).toBe(true);
    haptics.trigger('tap');
    expect(vibrateMock).toHaveBeenCalledWith(8);

    haptics.setEnabled(false);
    haptics.trigger('win');
    haptics.pulse([10, 20]);
    expect(vibrateMock).toHaveBeenCalledTimes(1);

    haptics.cancel();
    expect(vibrateMock).toHaveBeenCalledWith(0);
  });
});

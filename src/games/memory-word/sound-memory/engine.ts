import type { Difficulty } from '@/core/types';

export interface TonePad {
  id: number;
  label: string;
  symbol: string;
  color: string;
  glow: string;
  freqHz: number;
}

export const ALL_PADS: readonly TonePad[] = [
  { id: 0, label: 'Cyan', symbol: '●', color: '#00C8FF', glow: 'rgba(0,200,255,0.65)', freqHz: 261.63 },
  { id: 1, label: 'Violet', symbol: '▲', color: '#7657FF', glow: 'rgba(118,87,255,0.65)', freqHz: 329.63 },
  { id: 2, label: 'Emerald', symbol: '■', color: '#22C55E', glow: 'rgba(34,197,94,0.65)', freqHz: 392.0 },
  { id: 3, label: 'Amber', symbol: '◆', color: '#F59E0B', glow: 'rgba(245,158,11,0.65)', freqHz: 523.25 },
  { id: 4, label: 'Rose', symbol: '★', color: '#EC4899', glow: 'rgba(236,72,153,0.65)', freqHz: 587.33 },
  { id: 5, label: 'Orange', symbol: '✚', color: '#F97316', glow: 'rgba(249,115,22,0.65)', freqHz: 659.25 },
] as const;

export interface SoundMemoryState {
  padCount: number;
  sequence: number[];
  inputIndex: number;
  round: number;
  score: number;
  phase: 'idle' | 'showing' | 'input' | 'gameover';
  stepMs: number;
  difficulty: Difficulty;
}

export function createSoundMemoryState(difficulty: Difficulty): SoundMemoryState {
  return {
    padCount: difficulty === 'hard' ? 6 : 4,
    sequence: [],
    inputIndex: 0,
    round: 0,
    score: 0,
    phase: 'idle',
    stepMs: difficulty === 'hard' ? 360 : difficulty === 'medium' ? 460 : 580,
    difficulty,
  };
}

export function appendNextStep(state: SoundMemoryState): SoundMemoryState {
  const nextPad = Math.floor(Math.random() * state.padCount);
  const sequence = [...state.sequence, nextPad];
  return {
    ...state,
    sequence,
    inputIndex: 0,
    round: sequence.length,
    phase: 'showing',
  };
}

export function pressPad(
  state: SoundMemoryState,
  padId: number
): { next: SoundMemoryState; result: 'ok' | 'round-clear' | 'wrong' } {
  if (state.phase !== 'input') return { next: state, result: 'ok' };
  const expected = state.sequence[state.inputIndex];
  if (padId !== expected) {
    return { next: { ...state, phase: 'gameover' }, result: 'wrong' };
  }
  const nextIdx = state.inputIndex + 1;
  const score = state.score + 10;
  if (nextIdx >= state.sequence.length) {
    return {
      next: { ...state, inputIndex: nextIdx, score: score + state.round * 15, phase: 'showing' },
      result: 'round-clear',
    };
  }
  return {
    next: { ...state, inputIndex: nextIdx, score },
    result: 'ok',
  };
}

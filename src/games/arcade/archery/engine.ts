import type { Difficulty } from '@/core/types';

export const AR_W = 320;
export const AR_H = 380;
export const TARGET_R = 96;
export const TARGET_Y = 152;

export interface ArrowHit {
  x: number;
  y: number;
  pts: number;
}

export interface ArcheryState {
  arrowsLeft: number;
  score: number;
  windX: number; // -1.0 .. 1.0
  windY: number;
  targetX: number;
  targetPhase: number;
  hits: ArrowHit[];
  lastPoints: number | null;
  done: boolean;
  difficulty: Difficulty;
}

function randomWind(difficulty: Difficulty): { x: number; y: number } {
  const max = difficulty === 'hard' ? 1.0 : difficulty === 'medium' ? 0.65 : 0.25;
  return {
    x: Number(((Math.random() - 0.5) * 2 * max).toFixed(2)),
    y: Number(((Math.random() - 0.5) * 1.4 * max).toFixed(2)),
  };
}

export function createArcheryState(difficulty: Difficulty): ArcheryState {
  const w = randomWind(difficulty);
  return {
    arrowsLeft: 10,
    score: 0,
    windX: w.x,
    windY: w.y,
    targetX: AR_W / 2,
    targetPhase: 0,
    hits: [],
    lastPoints: null,
    done: false,
    difficulty,
  };
}

export function releaseArrow(state: ArcheryState, aimX: number, aimY: number): ArcheryState {
  if (state.done || state.arrowsLeft <= 0) return state;
  // Wind shifts arrow landing position
  const windPx = state.difficulty === 'hard' ? 36 : state.difficulty === 'medium' ? 24 : 10;
  const hitX = aimX + state.windX * windPx;
  const hitY = aimY + state.windY * windPx;

  const dist = Math.hypot(hitX - state.targetX, hitY - TARGET_Y);
  const norm = dist / TARGET_R;
  let pts = 0;
  if (norm <= 0.14) pts = 10;
  else if (norm <= 0.3) pts = 8;
  else if (norm <= 0.48) pts = 6;
  else if (norm <= 0.66) pts = 4;
  else if (norm <= 0.84) pts = 2;
  else if (norm <= 1.0) pts = 1;

  const nextWind = randomWind(state.difficulty);
  const arrowsLeft = state.arrowsLeft - 1;
  return {
    ...state,
    arrowsLeft,
    score: state.score + pts,
    windX: nextWind.x,
    windY: nextWind.y,
    hits: [...state.hits, { x: hitX, y: hitY, pts }],
    lastPoints: pts,
    done: arrowsLeft <= 0,
  };
}

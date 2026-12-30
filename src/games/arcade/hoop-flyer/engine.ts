import type { Difficulty } from '@/core/types';

export const HF_W = 340;
export const HF_H = 500;

export interface Hoop {
  x: number;
  y: number;
  gap: number;
  passed: boolean;
}

export interface HoopFlyerState {
  ballX: number;
  ballY: number;
  vy: number;
  hoops: Hoop[];
  score: number;
  streak: number;
  started: boolean;
  gameOver: boolean;
  gravity: number;
  flapPower: number;
  speed: number;
  gapSize: number;
}

export function createHoopFlyerState(difficulty: Difficulty): HoopFlyerState {
  const gapSize = difficulty === 'hard' ? 112 : difficulty === 'medium' ? 132 : 152;
  const speed = difficulty === 'hard' ? 165 : difficulty === 'medium' ? 135 : 112;
  return {
    ballX: 90,
    ballY: HF_H * 0.45,
    vy: 0,
    hoops: [
      { x: 300, y: 210, gap: gapSize, passed: false },
      { x: 500, y: 290, gap: gapSize, passed: false },
    ],
    score: 0,
    streak: 0,
    started: false,
    gameOver: false,
    gravity: 690,
    flapPower: -275,
    speed,
    gapSize,
  };
}

export function flapBall(state: HoopFlyerState): HoopFlyerState {
  if (state.gameOver) return state;
  return { ...state, started: true, vy: state.flapPower };
}

export function stepHoopFlyer(state: HoopFlyerState, dtSec: number): { next: HoopFlyerState; event: 'none' | 'score' | 'crash' } {
  if (!state.started || state.gameOver) return { next: state, event: 'none' };

  const vy = state.vy + state.gravity * dtSec;
  const ballY = state.ballY + vy * dtSec;
  const ballR = 14;

  if (ballY + ballR >= HF_H - 16 || ballY - ballR <= 8) {
    return { next: { ...state, ballY, vy, gameOver: true }, event: 'crash' };
  }

  let score = state.score;
  let streak = state.streak;
  let event: 'none' | 'score' | 'crash' = 'none';

  const hoops = state.hoops.map((h) => ({ ...h, x: h.x - state.speed * dtSec }));

  for (const h of hoops) {
    const halfGap = h.gap / 2;
    const withinX = Math.abs(state.ballX - h.x) < 16 + ballR * 0.6;
    if (withinX) {
      // Rim collision check (upper/lower pole segments)
      if (ballY - ballR < h.y - halfGap || ballY + ballR > h.y + halfGap) {
        return { next: { ...state, ballY, vy, hoops, gameOver: true }, event: 'crash' };
      }
    }
    if (!h.passed && h.x < state.ballX - 18) {
      h.passed = true;
      streak += 1;
      score += 1 + (streak >= 3 ? 1 : 0);
      event = 'score';
    }
  }

  // Recycle off-screen hoops
  const visible = hoops.filter((h) => h.x > -40);
  while (visible.length < 2) {
    const lastX = visible.length > 0 ? Math.max(...visible.map((h) => h.x)) : HF_W;
    visible.push({
      x: lastX + 205,
      y: 120 + Math.random() * (HF_H - 250),
      gap: state.gapSize,
      passed: false,
    });
  }

  return {
    next: { ...state, ballY, vy, hoops: visible, score, streak },
    event,
  };
}

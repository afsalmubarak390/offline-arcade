import type { Difficulty, PlayMode } from '@/core/types';

export const SP_W = 320;
export const SP_H = 440;
export const GOAL_W = 110;

export interface Disc {
  id: string;
  team: 0 | 1 | 'ball'; // 0=Blue (bottom), 1=Coral (top)
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export interface SoccerPoolState {
  discs: Disc[];
  scores: [number, number]; // [Blue FC, Coral FC]
  turn: 0 | 1;
  moving: boolean;
  goalBanner: string | null;
  winner: 0 | 1 | null;
  moves: number;
  targetGoals: number;
  mode: PlayMode;
  difficulty: Difficulty;
}

export function resetKickoff(scores: [number, number], turn: 0 | 1, mode: PlayMode, difficulty: Difficulty, moves: number): SoccerPoolState {
  const discs: Disc[] = [
    { id: 'ball', team: 'ball', x: SP_W / 2, y: SP_H / 2, vx: 0, vy: 0, r: 11 },
    // Blue FC (bottom, player 0)
    { id: 'b0', team: 0, x: SP_W / 2, y: SP_H - 58, vx: 0, vy: 0, r: 18 },
    { id: 'b1', team: 0, x: SP_W * 0.28, y: SP_H - 120, vx: 0, vy: 0, r: 18 },
    { id: 'b2', team: 0, x: SP_W * 0.72, y: SP_H - 120, vx: 0, vy: 0, r: 18 },
    // Coral FC (top, player 1 / AI)
    { id: 'r0', team: 1, x: SP_W / 2, y: 58, vx: 0, vy: 0, r: 18 },
    { id: 'r1', team: 1, x: SP_W * 0.28, y: 120, vx: 0, vy: 0, r: 18 },
    { id: 'r2', team: 1, x: SP_W * 0.72, y: 120, vx: 0, vy: 0, r: 18 },
  ];
  return {
    discs,
    scores,
    turn,
    moving: false,
    goalBanner: null,
    winner: null,
    moves,
    targetGoals: 3,
    mode,
    difficulty,
  };
}

export function createSoccerPoolState(difficulty: Difficulty, mode: PlayMode): SoccerPoolState {
  return resetKickoff([0, 0], 0, mode, difficulty, 0);
}

export function shootDisc(state: SoccerPoolState, id: string, vx: number, vy: number): void {
  const disc = state.discs.find((d) => d.id === id);
  if (!disc) return;
  const maxSpeed = 620;
  const mag = Math.hypot(vx, vy);
  if (mag < 25) return;
  const scale = mag > maxSpeed ? maxSpeed / mag : 1;
  disc.vx = vx * scale;
  disc.vy = vy * scale;
  state.moving = true;
  state.moves++;
  state.goalBanner = null;
}

export function stepSoccerPool(state: SoccerPoolState, dtSec: number): 'none' | 'goal0' | 'goal1' | 'settled' {
  if (!state.moving || state.winner !== null) return 'none';
  const friction = Math.pow(0.24, dtSec);
  const gLeft = (SP_W - GOAL_W) / 2;
  const gRight = (SP_W + GOAL_W) / 2;

  for (const d of state.discs) {
    d.x += d.vx * dtSec;
    d.y += d.vy * dtSec;
    d.vx *= friction;
    d.vy *= friction;
    if (Math.hypot(d.vx, d.vy) < 8) { d.vx = 0; d.vy = 0; }

    // Walls
    if (d.x - d.r < 0) { d.x = d.r; d.vx = Math.abs(d.vx) * 0.8; }
    if (d.x + d.r > SP_W) { d.x = SP_W - d.r; d.vx = -Math.abs(d.vx) * 0.8; }

    const inGoalX = d.x > gLeft + d.r * 0.4 && d.x < gRight - d.r * 0.4;
    if (d.team === 'ball' && inGoalX) {
      if (d.y < 0) {
        state.scores[0]++;
        state.moving = false;
        if (state.scores[0] >= state.targetGoals) state.winner = 0;
        return 'goal0';
      }
      if (d.y > SP_H) {
        state.scores[1]++;
        state.moving = false;
        if (state.scores[1] >= state.targetGoals) state.winner = 1;
        return 'goal1';
      }
    } else {
      if (d.y - d.r < 0) { d.y = d.r; d.vy = Math.abs(d.vy) * 0.8; }
      if (d.y + d.r > SP_H) { d.y = SP_H - d.r; d.vy = -Math.abs(d.vy) * 0.8; }
    }
  }

  // Pairwise elastic collisions
  for (let i = 0; i < state.discs.length; i++) {
    for (let j = i + 1; j < state.discs.length; j++) {
      const a = state.discs[i];
      const b = state.discs[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.r + b.r;
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const dvx = b.vx - a.vx;
        const dvy = b.vy - a.vy;
        const vn = dvx * nx + dvy * ny;
        if (vn < 0) {
          const mA = a.team === 'ball' ? 0.65 : 1;
          const mB = b.team === 'ball' ? 0.65 : 1;
          const imp = (-1.85 * vn) / (1 / mA + 1 / mB);
          a.vx -= (imp / mA) * nx;
          a.vy -= (imp / mA) * ny;
          b.vx += (imp / mB) * nx;
          b.vy += (imp / mB) * ny;
        }
      }
    }
  }

  const anyMoving = state.discs.some((d) => Math.abs(d.vx) > 0 || Math.abs(d.vy) > 0);
  if (!anyMoving) {
    state.moving = false;
    state.turn = state.turn === 0 ? 1 : 0;
    return 'settled';
  }
  return 'none';
}

export function performAiKick(state: SoccerPoolState): void {
  const ball = state.discs.find((d) => d.team === 'ball');
  const strikers = state.discs.filter((d) => d.team === 1);
  if (!ball || strikers.length === 0) return;
  const pick = strikers.reduce((best, s) =>
    Math.hypot(s.x - ball.x, s.y - ball.y) < Math.hypot(best.x - ball.x, best.y - ball.y) ? s : best
  );
  const dx = ball.x - pick.x;
  const dy = ball.y - pick.y;
  const spread = state.difficulty === 'easy' ? 0.5 : state.difficulty === 'medium' ? 0.2 : 0.05;
  const len = Math.max(1, Math.hypot(dx, dy));
  const power = 480 + Math.random() * 110;
  shootDisc(state, pick.id, (dx / len + (Math.random() - 0.5) * spread) * power, (dy / len + (Math.random() - 0.5) * spread) * power);
}

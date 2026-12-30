import type { Difficulty, PlayMode } from '@/core/types';

export const PL_W = 300;
export const PL_H = 480;
export const POCKET_R = 17;
export const BALL_R = 9;

export interface PoolBall {
  num: number; // 0 = cue, 1..7 solid, 8 = eight ball, 9..15 stripe
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  potted: boolean;
}

export interface PoolState {
  balls: PoolBall[];
  turn: 0 | 1;
  moving: boolean;
  pocketedCount: [number, number];
  winner: 0 | 1 | null;
  lastMessage: string;
  shots: number;
  mode: PlayMode;
  difficulty: Difficulty;
}

export const POCKETS: Array<{ x: number; y: number }> = [
  { x: 10, y: 10 },
  { x: PL_W - 10, y: 10 },
  { x: 6, y: PL_H / 2 },
  { x: PL_W - 6, y: PL_H / 2 },
  { x: 10, y: PL_H - 10 },
  { x: PL_W - 10, y: PL_H - 10 },
];

const BALL_COLORS: Record<number, string> = {
  0: '#ffffff',
  1: '#EAB308', 2: '#3B82F6', 3: '#EF4444', 4: '#A855F7', 5: '#F97316', 6: '#22C55E', 7: '#991B1B',
  8: '#0f172a',
  9: '#FDE047', 10: '#60A5FA', 11: '#F87171', 12: '#C084FC', 13: '#FB923C', 14: '#4ADE80', 15: '#DC2626',
};

export function createPoolState(difficulty: Difficulty, mode: PlayMode): PoolState {
  const balls: PoolBall[] = [
    { num: 0, x: PL_W / 2, y: PL_H * 0.77, vx: 0, vy: 0, color: BALL_COLORS[0], potted: false },
  ];
  // 5-row triangle rack centered near top
  const rackOrder = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  let idx = 0;
  const startY = 148;
  const dy = BALL_R * 1.78;
  for (let row = 0; row < 5; row++) {
    const count = row + 1;
    const rowWidth = (count - 1) * BALL_R * 2.08;
    const x0 = PL_W / 2 - rowWidth / 2;
    for (let k = 0; k < count; k++) {
      const num = rackOrder[idx++];
      balls.push({
        num,
        x: x0 + k * BALL_R * 2.08,
        y: startY - row * dy,
        vx: 0,
        vy: 0,
        color: BALL_COLORS[num],
        potted: false,
      });
    }
  }
  return {
    balls,
    turn: 0,
    moving: false,
    pocketedCount: [0, 0],
    winner: null,
    lastMessage: 'Drag back from the white cue ball to aim and shoot!',
    shots: 0,
    mode,
    difficulty,
  };
}

export function shootCueBall(state: PoolState, vx: number, vy: number): void {
  const cue = state.balls[0];
  if (!cue || state.moving || state.winner !== null) return;
  const max = 680;
  const mag = Math.hypot(vx, vy);
  if (mag < 25) return;
  const scale = mag > max ? max / mag : 1;
  cue.vx = vx * scale;
  cue.vy = vy * scale;
  state.moving = true;
  state.shots++;
}

export function stepPool(state: PoolState, dtSec: number): 'none' | 'pocket' | 'settled' | 'win' | 'scratch-8' {
  if (!state.moving || state.winner !== null) return 'none';
  const friction = Math.pow(0.28, dtSec);
  let pottedAny = false;
  let scratchedCue = false;
  let potted8 = false;

  for (const b of state.balls) {
    if (b.potted) continue;
    b.x += b.vx * dtSec;
    b.y += b.vy * dtSec;
    b.vx *= friction;
    b.vy *= friction;
    if (Math.hypot(b.vx, b.vy) < 9) { b.vx = 0; b.vy = 0; }

    // Rail bounce
    if (b.x - BALL_R < 10) { b.x = 10 + BALL_R; b.vx = Math.abs(b.vx) * 0.82; }
    if (b.x + BALL_R > PL_W - 10) { b.x = PL_W - 10 - BALL_R; b.vx = -Math.abs(b.vx) * 0.82; }
    if (b.y - BALL_R < 10) { b.y = 10 + BALL_R; b.vy = Math.abs(b.vy) * 0.82; }
    if (b.y + BALL_R > PL_H - 10) { b.y = PL_H - 10 - BALL_R; b.vy = -Math.abs(b.vy) * 0.82; }

    // Pocket check
    for (const pk of POCKETS) {
      if (Math.hypot(b.x - pk.x, b.y - pk.y) < POCKET_R) {
        if (b.num === 0) {
          scratchedCue = true;
          b.x = PL_W / 2; b.y = PL_H * 0.77; b.vx = 0; b.vy = 0;
        } else {
          b.potted = true; b.vx = 0; b.vy = 0;
          if (b.num === 8) potted8 = true;
          else {
            state.pocketedCount[state.turn]++;
            pottedAny = true;
          }
        }
        break;
      }
    }
  }

  // Elastic ball-ball collisions
  for (let i = 0; i < state.balls.length; i++) {
    const a = state.balls[i];
    if (a.potted) continue;
    for (let j = i + 1; j < state.balls.length; j++) {
      const b = state.balls[j];
      if (b.potted) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = BALL_R * 2;
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vn < 0) {
          const imp = -0.96 * vn;
          a.vx -= imp * nx; a.vy -= imp * ny;
          b.vx += imp * nx; b.vy += imp * ny;
        }
      }
    }
  }

  if (potted8) {
    state.moving = false;
    const otherBallsLeft = state.balls.some((b) => b.num !== 0 && b.num !== 8 && !b.potted);
    if (scratchedCue || otherBallsLeft) {
      state.winner = state.turn === 0 ? 1 : 0;
      state.lastMessage = '8-ball pocketed early! Opponent wins.';
      return 'scratch-8';
    }
    state.winner = state.turn;
    state.lastMessage = `Player ${state.turn + 1} sunk the 8-ball to win!`;
    return 'win';
  }

  const anyMoving = state.balls.some((b) => !b.potted && (Math.abs(b.vx) > 0 || Math.abs(b.vy) > 0));
  if (!anyMoving) {
    state.moving = false;
    if (scratchedCue) {
      state.turn = state.turn === 0 ? 1 : 0;
      state.lastMessage = 'Scratch! Cue ball spotted — opponent shoots.';
    } else if (!pottedAny) {
      state.turn = state.turn === 0 ? 1 : 0;
      state.lastMessage = `Turn: Player ${state.turn + 1}`;
    } else {
      state.lastMessage = 'Nice pot! Shoot again.';
    }
    return 'settled';
  }
  return pottedAny ? 'pocket' : 'none';
}

export function performAiPoolShot(state: PoolState): void {
  const cue = state.balls[0];
  const targets = state.balls.filter((b) => b.num !== 0 && b.num !== 8 && !b.potted);
  const target = targets[Math.floor(Math.random() * targets.length)] ?? state.balls.find((b) => b.num === 8);
  if (!cue || !target) return;
  const dx = target.x - cue.x;
  const dy = target.y - cue.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const noise = state.difficulty === 'easy' ? 0.3 : state.difficulty === 'medium' ? 0.14 : 0.04;
  const power = 460 + Math.random() * 140;
  shootCueBall(state, (dx / len + (Math.random() - 0.5) * noise) * power, (dy / len + (Math.random() - 0.5) * noise) * power);
}

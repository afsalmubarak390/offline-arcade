import type { Difficulty, PlayMode } from '@/core/types';

export const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5] as const;
export const BOARD_SIZE = 300;
export const BOARD_R = 132;

export interface DartHit {
  x: number;
  y: number;
  points: number;
  label: string;
}

export interface DartsState {
  scores: [number, number]; // countdown from 301
  turnStartScore: number;
  dartsLeft: number;
  turn: 0 | 1;
  recentHits: DartHit[];
  winner: 0 | 1 | null;
  lastMessage: string;
  mode: PlayMode;
  difficulty: Difficulty;
  throwsTotal: number;
}

export function createDartsState(difficulty: Difficulty, mode: PlayMode): DartsState {
  return {
    scores: [301, 301],
    turnStartScore: 301,
    dartsLeft: 3,
    turn: 0,
    recentHits: [],
    winner: null,
    lastMessage: 'Aim with the moving crosshair and tap Throw to hit zero!',
    mode,
    difficulty,
    throwsTotal: 0,
  };
}

export function scoreDartAt(dx: number, dy: number): DartHit {
  const dist = Math.hypot(dx, dy);
  const norm = dist / BOARD_R;
  const x = BOARD_SIZE / 2 + dx;
  const y = BOARD_SIZE / 2 + dy;

  if (norm > 1.0) return { x, y, points: 0, label: 'MISS' };
  if (norm <= 0.08) return { x, y, points: 50, label: 'BULL 50' };
  if (norm <= 0.16) return { x, y, points: 25, label: '25' };

  // Angle clockwise from top (-PI/2)
  let angle = Math.atan2(dy, dx) + Math.PI / 2;
  if (angle < 0) angle += Math.PI * 2;
  const sectorIdx = Math.floor(((angle + Math.PI / 20) % (Math.PI * 2)) / (Math.PI / 10));
  const base = SECTORS[sectorIdx % 20];

  if (norm >= 0.9 && norm <= 1.0) return { x, y, points: base * 2, label: `D${base}` };
  if (norm >= 0.56 && norm <= 0.66) return { x, y, points: base * 3, label: `T${base}` };
  return { x, y, points: base, label: `${base}` };
}

export function applyDartThrow(state: DartsState, dx: number, dy: number): DartsState {
  if (state.winner !== null) return state;
  const hit = scoreDartAt(dx, dy);
  const p = state.turn;
  const nextRem = state.scores[p] - hit.points;
  const scores: [number, number] = [state.scores[0], state.scores[1]];
  const recentHits = [...state.recentHits.slice(-8), hit];

  if (nextRem < 0) {
    // Bust! Revert score to start of turn and pass
    scores[p] = state.turnStartScore;
    const nextTurn: 0 | 1 = p === 0 ? 1 : 0;
    return {
      ...state,
      scores,
      turn: nextTurn,
      turnStartScore: scores[nextTurn],
      dartsLeft: 3,
      recentHits,
      throwsTotal: state.throwsTotal + 1,
      lastMessage: `BUST (${hit.label})! Reverted to ${state.turnStartScore}.`,
    };
  }

  scores[p] = nextRem;
  if (nextRem === 0) {
    return {
      ...state,
      scores,
      recentHits,
      winner: p,
      throwsTotal: state.throwsTotal + 1,
      lastMessage: `${hit.label} — Checkout! ${p === 0 ? 'Player 1' : state.mode === 'vs-ai' ? 'AI' : 'Player 2'} wins!`,
    };
  }

  const dartsLeft = state.dartsLeft - 1;
  if (dartsLeft <= 0) {
    const nextTurn: 0 | 1 = p === 0 ? 1 : 0;
    return {
      ...state,
      scores,
      turn: nextTurn,
      turnStartScore: scores[nextTurn],
      dartsLeft: 3,
      recentHits,
      throwsTotal: state.throwsTotal + 1,
      lastMessage: `${hit.label} (${hit.points}). Turn over!`,
    };
  }

  return {
    ...state,
    scores,
    dartsLeft,
    recentHits,
    throwsTotal: state.throwsTotal + 1,
    lastMessage: `${hit.label} (−${hit.points}) • ${dartsLeft} dart(s) left`,
  };
}

export function simulateAiThrow(difficulty: Difficulty): { dx: number; dy: number } {
  const spread = difficulty === 'hard' ? 16 : difficulty === 'medium' ? 36 : 62;
  // Aim near treble 20 (0, -0.61 * R)
  return {
    dx: (Math.random() - 0.5) * spread * 2,
    dy: -BOARD_R * 0.61 + (Math.random() - 0.5) * spread * 2,
  };
}

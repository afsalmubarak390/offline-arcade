import type { Difficulty, PlayMode } from '@/core/types';

export interface DotsAndBoxesState {
  dots: number; // grid of N×N dots -> (N-1)×(N-1) boxes
  hEdges: number[][]; // N × (N-1), 0 = empty, 1/2 = player
  vEdges: number[][]; // (N-1) × N
  boxes: number[][]; // (N-1) × (N-1)
  turn: 1 | 2;
  scores: [number, number];
  winner: 1 | 2 | 'draw' | null;
  moves: number;
  mode: PlayMode;
  difficulty: Difficulty;
}

export function createDotsAndBoxesState(difficulty: Difficulty, mode: PlayMode): DotsAndBoxesState {
  const dots = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 5 : 4;
  return {
    dots,
    hEdges: Array.from({ length: dots }, () => new Array<number>(dots - 1).fill(0)),
    vEdges: Array.from({ length: dots - 1 }, () => new Array<number>(dots).fill(0)),
    boxes: Array.from({ length: dots - 1 }, () => new Array<number>(dots - 1).fill(0)),
    turn: 1,
    scores: [0, 0],
    winner: null,
    moves: 0,
    mode,
    difficulty,
  };
}

export interface EdgeMove {
  dir: 'h' | 'v';
  r: number;
  c: number;
}

export function getAvailableEdges(state: DotsAndBoxesState): EdgeMove[] {
  const out: EdgeMove[] = [];
  for (let r = 0; r < state.dots; r++) {
    for (let c = 0; c < state.dots - 1; c++) {
      if (state.hEdges[r][c] === 0) out.push({ dir: 'h', r, c });
    }
  }
  for (let r = 0; r < state.dots - 1; r++) {
    for (let c = 0; c < state.dots; c++) {
      if (state.vEdges[r][c] === 0) out.push({ dir: 'v', r, c });
    }
  }
  return out;
}

function countBoxSides(h: number[][], v: number[][], br: number, bc: number): number {
  return (h[br][bc] ? 1 : 0) + (h[br + 1][bc] ? 1 : 0) + (v[br][bc] ? 1 : 0) + (v[br][bc + 1] ? 1 : 0);
}

export function drawEdge(state: DotsAndBoxesState, move: EdgeMove): { next: DotsAndBoxesState; claimed: number } {
  if (state.winner) return { next: state, claimed: 0 };
  const hEdges = state.hEdges.map((row) => [...row]);
  const vEdges = state.vEdges.map((row) => [...row]);
  const boxes = state.boxes.map((row) => [...row]);

  if (move.dir === 'h') {
    if (hEdges[move.r][move.c] !== 0) return { next: state, claimed: 0 };
    hEdges[move.r][move.c] = state.turn;
  } else {
    if (vEdges[move.r][move.c] !== 0) return { next: state, claimed: 0 };
    vEdges[move.r][move.c] = state.turn;
  }

  let claimed = 0;
  for (let br = 0; br < state.dots - 1; br++) {
    for (let bc = 0; bc < state.dots - 1; bc++) {
      if (boxes[br][bc] === 0 && countBoxSides(hEdges, vEdges, br, bc) === 4) {
        boxes[br][bc] = state.turn;
        claimed++;
      }
    }
  }

  const scores: [number, number] = [state.scores[0], state.scores[1]];
  scores[state.turn - 1] += claimed;
  const totalBoxes = (state.dots - 1) * (state.dots - 1);
  const done = scores[0] + scores[1] === totalBoxes;
  const winner: DotsAndBoxesState['winner'] = done
    ? scores[0] > scores[1]
      ? 1
      : scores[1] > scores[0]
        ? 2
        : 'draw'
    : null;

  return {
    next: {
      ...state,
      hEdges,
      vEdges,
      boxes,
      scores,
      turn: claimed > 0 ? state.turn : state.turn === 1 ? 2 : 1,
      winner,
      moves: state.moves + 1,
    },
    claimed,
  };
}

export function chooseAiEdge(state: DotsAndBoxesState): EdgeMove | null {
  const moves = getAvailableEdges(state);
  if (moves.length === 0) return null;
  if (state.difficulty === 'easy') return moves[Math.floor(Math.random() * moves.length)];

  // 1. Always take a box-closing move
  for (const m of moves) {
    if (drawEdge(state, m).claimed > 0) return m;
  }
  // 2. Avoid creating a 3-sided gift box for opponent
  const safe = moves.filter((m) => {
    const { next } = drawEdge(state, m);
    for (let br = 0; br < next.dots - 1; br++) {
      for (let bc = 0; bc < next.dots - 1; bc++) {
        if (next.boxes[br][bc] === 0 && countBoxSides(next.hEdges, next.vEdges, br, bc) === 3) {
          return false;
        }
      }
    }
    return true;
  });
  const pool = safe.length > 0 ? safe : moves;
  return pool[Math.floor(Math.random() * pool.length)];
}

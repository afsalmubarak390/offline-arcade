import type { Difficulty, PlayMode } from '@/core/types';
import { findBestMove } from '@/shared/ai/minimax';

export type CheckerPiece = { color: 'r' | 'b'; king: boolean } | null;

export interface CheckersMove {
  from: number;
  to: number;
  jumpSq?: number;
}

export interface CheckersState {
  board: CheckerPiece[]; // 64
  turn: 'r' | 'b'; // Red ('r') moves up (row decreasing), Black ('b') moves down
  mustContinueFrom: number | null;
  winner: 'r' | 'b' | null;
  moves: number;
  capturesR: number;
  capturesB: number;
  mode: PlayMode;
  difficulty: Difficulty;
}

export function createCheckersState(difficulty: Difficulty, mode: PlayMode): CheckersState {
  const board: CheckerPiece[] = new Array(64).fill(null);
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r * 8 + c] = { color: 'b', king: false };
        else if (r > 4) board[r * 8 + c] = { color: 'r', king: false };
      }
    }
  }
  return {
    board,
    turn: 'r',
    mustContinueFrom: null,
    winner: null,
    moves: 0,
    capturesR: 0,
    capturesB: 0,
    mode,
    difficulty,
  };
}

function getPieceMoves(board: CheckerPiece[], sq: number): { simple: CheckersMove[]; jumps: CheckersMove[] } {
  const p = board[sq];
  if (!p) return { simple: [], jumps: [] };
  const r = Math.floor(sq / 8);
  const c = sq % 8;
  const dirs = p.king ? [-1, 1] : p.color === 'r' ? [-1] : [1];
  const simple: CheckersMove[] = [];
  const jumps: CheckersMove[] = [];

  for (const dr of dirs) {
    for (const dc of [-1, 1]) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) continue;
      const to = nr * 8 + nc;
      if (!board[to]) {
        simple.push({ from: sq, to });
      } else if (board[to]!.color !== p.color) {
        const jr = r + dr * 2, jc = c + dc * 2;
        if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && !board[jr * 8 + jc]) {
          jumps.push({ from: sq, to: jr * 8 + jc, jumpSq: to });
        }
      }
    }
  }
  return { simple, jumps };
}

export function getLegalCheckersMoves(state: CheckersState): CheckersMove[] {
  if (state.mustContinueFrom !== null) {
    return getPieceMoves(state.board, state.mustContinueFrom).jumps;
  }
  const allJumps: CheckersMove[] = [];
  const allSimple: CheckersMove[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = state.board[sq];
    if (!p || p.color !== state.turn) continue;
    const { simple, jumps } = getPieceMoves(state.board, sq);
    allJumps.push(...jumps);
    allSimple.push(...simple);
  }
  return allJumps.length > 0 ? allJumps : allSimple;
}

export function applyCheckersMove(state: CheckersState, move: CheckersMove): CheckersState {
  const board = state.board.map((p) => (p ? { ...p } : null));
  const piece = board[move.from];
  if (!piece) return state;

  board[move.from] = null;
  let capturesR = state.capturesR;
  let capturesB = state.capturesB;
  if (move.jumpSq !== undefined) {
    board[move.jumpSq] = null;
    if (state.turn === 'r') capturesR++;
    else capturesB++;
  }

  const destRow = Math.floor(move.to / 8);
  const crowned = !piece.king && ((piece.color === 'r' && destRow === 0) || (piece.color === 'b' && destRow === 7));
  board[move.to] = { color: piece.color, king: piece.king || crowned };

  // Multi-jump continuation
  if (move.jumpSq !== undefined && !crowned) {
    const moreJumps = getPieceMoves(board, move.to).jumps;
    if (moreJumps.length > 0) {
      return {
        ...state,
        board,
        mustContinueFrom: move.to,
        capturesR,
        capturesB,
        moves: state.moves + 1,
      };
    }
  }

  const nextTurn: 'r' | 'b' = state.turn === 'r' ? 'b' : 'r';
  const nextState: CheckersState = {
    ...state,
    board,
    turn: nextTurn,
    mustContinueFrom: null,
    capturesR,
    capturesB,
    moves: state.moves + 1,
    winner: null,
  };
  if (getLegalCheckersMoves(nextState).length === 0) {
    nextState.winner = state.turn;
  }
  return nextState;
}

export function chooseAiCheckersMove(state: CheckersState): CheckersMove | null {
  const legal = getLegalCheckersMoves(state);
  if (legal.length === 0) return null;
  if (state.difficulty === 'easy') return legal[Math.floor(Math.random() * legal.length)];
  const depth = state.difficulty === 'hard' ? 5 : 3;
  const res = findBestMove<CheckersState, CheckersMove>({
    state,
    maxDepth: depth,
    timeBudgetMs: 280,
    maximizing: true, // AI plays Black ('b')
    getMoves: getLegalCheckersMoves,
    applyMove: applyCheckersMove,
    isTerminal: (s) => s.winner !== null,
    evaluate: (s) => {
      if (s.winner === 'b') return 10000;
      if (s.winner === 'r') return -10000;
      let score = 0;
      for (const p of s.board) {
        if (!p) continue;
        const v = p.king ? 18 : 10;
        score += p.color === 'b' ? v : -v;
      }
      return score;
    },
    isMaximizingPlayer: (s) => s.turn === 'b',
  });
  return res.move ?? legal[0];
}

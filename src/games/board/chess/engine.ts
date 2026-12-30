import type { Difficulty, PlayMode } from '@/core/types';
import { findBestMove } from '@/shared/ai/minimax';

export type ChessColor = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export interface ChessPiece {
  color: ChessColor;
  type: PieceType;
}

export interface ChessMove {
  from: number; // 0..63 (row*8 + col, row 0 = rank 8)
  to: number;
  promotion?: PieceType;
  isEnPassant?: boolean;
  isCastle?: 'K' | 'Q' | 'k' | 'q';
  capture?: PieceType;
}

export interface CastlingRights {
  K: boolean;
  Q: boolean;
  k: boolean;
  q: boolean;
}

export interface ChessState {
  board: Array<ChessPiece | null>;
  turn: ChessColor;
  castling: CastlingRights;
  enPassant: number | null;
  halfMoveClock: number;
  fullMove: number;
  capturedByWhite: PieceType[];
  capturedByBlack: PieceType[];
  status: 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw';
  winner: ChessColor | 'draw' | null;
  lastMove: { from: number; to: number } | null;
  moveCount: number;
  mode: PlayMode;
  difficulty: Difficulty;
  history: Array<{
    board: Array<ChessPiece | null>;
    turn: ChessColor;
    castling: CastlingRights;
    enPassant: number | null;
    halfMoveClock: number;
    capturedByWhite: PieceType[];
    capturedByBlack: PieceType[];
    lastMove: { from: number; to: number } | null;
    moveCount: number;
  }>;
}

export const PIECE_GLYPH: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};

const PIECE_VALUE: Record<PieceType, number> = {
  p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000,
};

export function createChessState(difficulty: Difficulty, mode: PlayMode): ChessState {
  const board: Array<ChessPiece | null> = new Array(64).fill(null);
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  for (let c = 0; c < 8; c++) {
    board[c] = { color: 'b', type: back[c] };
    board[8 + c] = { color: 'b', type: 'p' };
    board[48 + c] = { color: 'w', type: 'p' };
    board[56 + c] = { color: 'w', type: back[c] };
  }
  return {
    board,
    turn: 'w',
    castling: { K: true, Q: true, k: true, q: true },
    enPassant: null,
    halfMoveClock: 0,
    fullMove: 1,
    capturedByWhite: [],
    capturedByBlack: [],
    status: 'playing',
    winner: null,
    lastMove: null,
    moveCount: 0,
    mode,
    difficulty,
    history: [],
  };
}

function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function isSquareAttacked(board: Array<ChessPiece | null>, sq: number, byColor: ChessColor): boolean {
  const r = Math.floor(sq / 8);
  const c = sq % 8;

  // Pawns
  const pawnDir = byColor === 'w' ? 1 : -1; // attacking FROM row r + pawnDir
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir;
    const pc = c + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr * 8 + pc];
      if (p && p.color === byColor && p.type === 'p') return true;
    }
  }
  // Knights
  const kMoves = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  for (const [dr, dc] of kMoves) {
    const nr = r + dr, nc = c + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr * 8 + nc];
      if (p && p.color === byColor && p.type === 'n') return true;
    }
  }
  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr, nc = c + dc;
      if (inBounds(nr, nc)) {
        const p = board[nr * 8 + nc];
        if (p && p.color === byColor && p.type === 'k') return true;
      }
    }
  }
  // Sliding ortho (R/Q)
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.color === byColor && (p.type === 'r' || p.type === 'q')) return true;
        break;
      }
      nr += dr; nc += dc;
    }
  }
  // Sliding diag (B/Q)
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    let nr = r + dr, nc = c + dc;
    while (inBounds(nr, nc)) {
      const p = board[nr * 8 + nc];
      if (p) {
        if (p.color === byColor && (p.type === 'b' || p.type === 'q')) return true;
        break;
      }
      nr += dr; nc += dc;
    }
  }
  return false;
}

export function findKing(board: Array<ChessPiece | null>, color: ChessColor): number {
  return board.findIndex((p) => p?.color === color && p.type === 'k');
}

export function inCheck(board: Array<ChessPiece | null>, color: ChessColor): boolean {
  const king = findKing(board, color);
  if (king === -1) return false;
  return isSquareAttacked(board, king, color === 'w' ? 'b' : 'w');
}

function generatePseudoMoves(state: ChessState): ChessMove[] {
  const { board, turn, castling, enPassant } = state;
  const moves: ChessMove[] = [];
  const opp: ChessColor = turn === 'w' ? 'b' : 'w';

  for (let sq = 0; sq < 64; sq++) {
    const p = board[sq];
    if (!p || p.color !== turn) continue;
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    if (p.type === 'p') {
      const dir = turn === 'w' ? -1 : 1;
      const startRow = turn === 'w' ? 6 : 1;
      const promoRow = turn === 'w' ? 0 : 7;
      const nr = r + dir;
      if (inBounds(nr, c) && !board[nr * 8 + c]) {
        const to = nr * 8 + c;
        if (nr === promoRow) {
          moves.push({ from: sq, to, promotion: 'q' });
        } else {
          moves.push({ from: sq, to });
          if (r === startRow && !board[(r + dir * 2) * 8 + c]) {
            moves.push({ from: sq, to: (r + dir * 2) * 8 + c });
          }
        }
      }
      for (const dc of [-1, 1]) {
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const to = nr * 8 + nc;
        const target = board[to];
        if (target && target.color === opp) {
          moves.push({
            from: sq,
            to,
            capture: target.type,
            promotion: nr === promoRow ? 'q' : undefined,
          });
        } else if (enPassant === to) {
          moves.push({ from: sq, to, isEnPassant: true, capture: 'p' });
        }
      }
    } else if (p.type === 'n') {
      for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const t = board[nr * 8 + nc];
        if (!t || t.color === opp) moves.push({ from: sq, to: nr * 8 + nc, capture: t?.type });
      }
    } else if (p.type === 'b' || p.type === 'r' || p.type === 'q') {
      const dirs: Array<[number, number]> = [];
      if (p.type !== 'r') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      if (p.type !== 'b') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          const to = nr * 8 + nc;
          const t = board[to];
          if (!t) moves.push({ from: sq, to });
          else {
            if (t.color === opp) moves.push({ from: sq, to, capture: t.type });
            break;
          }
          nr += dr; nc += dc;
        }
      }
    } else if (p.type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr, nc = c + dc;
          if (!inBounds(nr, nc)) continue;
          const t = board[nr * 8 + nc];
          if (!t || t.color === opp) moves.push({ from: sq, to: nr * 8 + nc, capture: t?.type });
        }
      }
      // Castling
      if (!isSquareAttacked(board, sq, opp)) {
        if (turn === 'w' && sq === 60) {
          if (castling.K && !board[61] && !board[62] && !isSquareAttacked(board, 61, 'b') && !isSquareAttacked(board, 62, 'b')) {
            moves.push({ from: 60, to: 62, isCastle: 'K' });
          }
          if (castling.Q && !board[59] && !board[58] && !board[57] && !isSquareAttacked(board, 59, 'b') && !isSquareAttacked(board, 58, 'b')) {
            moves.push({ from: 60, to: 58, isCastle: 'Q' });
          }
        } else if (turn === 'b' && sq === 4) {
          if (castling.k && !board[5] && !board[6] && !isSquareAttacked(board, 5, 'w') && !isSquareAttacked(board, 6, 'w')) {
            moves.push({ from: 4, to: 6, isCastle: 'k' });
          }
          if (castling.q && !board[3] && !board[2] && !board[1] && !isSquareAttacked(board, 3, 'w') && !isSquareAttacked(board, 2, 'w')) {
            moves.push({ from: 4, to: 2, isCastle: 'q' });
          }
        }
      }
    }
  }
  return moves;
}

function applyRaw(board: Array<ChessPiece | null>, move: ChessMove): Array<ChessPiece | null> {
  const next = board.map((p) => (p ? { ...p } : null));
  const moving = next[move.from];
  if (!moving) return next;
  next[move.from] = null;
  if (move.isEnPassant) {
    const capSq = moving.color === 'w' ? move.to + 8 : move.to - 8;
    next[capSq] = null;
  }
  if (move.isCastle === 'K') { next[61] = next[63]; next[63] = null; }
  else if (move.isCastle === 'Q') { next[59] = next[56]; next[56] = null; }
  else if (move.isCastle === 'k') { next[5] = next[7]; next[7] = null; }
  else if (move.isCastle === 'q') { next[3] = next[0]; next[0] = null; }
  next[move.to] = move.promotion ? { color: moving.color, type: move.promotion } : moving;
  return next;
}

export function getLegalMoves(state: ChessState): ChessMove[] {
  return generatePseudoMoves(state).filter((m) => !inCheck(applyRaw(state.board, m), state.turn));
}

export function applyChessMove(state: ChessState, move: ChessMove, saveHistory = true): ChessState {
  const piece = state.board[move.from];
  if (!piece) return state;
  const board = applyRaw(state.board, move);
  const nextTurn: ChessColor = state.turn === 'w' ? 'b' : 'w';
  const castling: CastlingRights = { ...state.castling };
  if (move.from === 60 || move.to === 60) { castling.K = false; castling.Q = false; }
  if (move.from === 4 || move.to === 4) { castling.k = false; castling.q = false; }
  if (move.from === 63 || move.to === 63) castling.K = false;
  if (move.from === 56 || move.to === 56) castling.Q = false;
  if (move.from === 7 || move.to === 7) castling.k = false;
  if (move.from === 0 || move.to === 0) castling.q = false;

  let enPassant: number | null = null;
  if (piece.type === 'p' && Math.abs(move.to - move.from) === 16) {
    enPassant = (move.from + move.to) / 2;
  }

  const capturedByWhite = [...state.capturedByWhite];
  const capturedByBlack = [...state.capturedByBlack];
  if (move.capture) {
    if (state.turn === 'w') capturedByWhite.push(move.capture);
    else capturedByBlack.push(move.capture);
  }

  const halfMoveClock = piece.type === 'p' || move.capture ? 0 : state.halfMoveClock + 1;
  const history = saveHistory
    ? [
        ...state.history.slice(-19),
        {
          board: state.board,
          turn: state.turn,
          castling: state.castling,
          enPassant: state.enPassant,
          halfMoveClock: state.halfMoveClock,
          capturedByWhite: state.capturedByWhite,
          capturedByBlack: state.capturedByBlack,
          lastMove: state.lastMove,
          moveCount: state.moveCount,
        },
      ]
    : [];

  const nextState: ChessState = {
    ...state,
    board,
    turn: nextTurn,
    castling,
    enPassant,
    halfMoveClock,
    fullMove: state.fullMove + (state.turn === 'b' ? 1 : 0),
    capturedByWhite,
    capturedByBlack,
    lastMove: { from: move.from, to: move.to },
    moveCount: state.moveCount + 1,
    status: 'playing',
    winner: null,
    history,
  };

  if (saveHistory) {
    const oppMoves = getLegalMoves(nextState);
    const check = inCheck(board, nextTurn);
    if (oppMoves.length === 0) {
      if (check) {
        nextState.status = 'checkmate';
        nextState.winner = state.turn;
      } else {
        nextState.status = 'stalemate';
        nextState.winner = 'draw';
      }
    } else if (halfMoveClock >= 100) {
      nextState.status = 'draw';
      nextState.winner = 'draw';
    } else if (check) {
      nextState.status = 'check';
    }
  }
  return nextState;
}

export function getMaterialScore(board: Array<ChessPiece | null>, color: ChessColor): number {
  let score = 0;
  for (const p of board) {
    if (p && p.color === color && p.type !== 'k') score += PIECE_VALUE[p.type] / 100;
  }
  return Math.round(score);
}

function evaluateChess(state: ChessState): number {
  // Positive favors White, Negative favors Black (AI)
  let score = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = state.board[sq];
    if (!p) continue;
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    const centerBonus = (3.5 - Math.abs(r - 3.5)) * 4 + (3.5 - Math.abs(c - 3.5)) * 4;
    const advBonus = p.type === 'p' ? (p.color === 'w' ? (6 - r) * 8 : (r - 1) * 8) : 0;
    const val = PIECE_VALUE[p.type] + centerBonus + advBonus;
    score += p.color === 'w' ? val : -val;
  }
  return score;
}

export function chooseAiChessMove(state: ChessState): ChessMove | null {
  const legal = getLegalMoves(state);
  if (legal.length === 0) return null;
  if (state.difficulty === 'easy') {
    const captures = legal.filter((m) => m.capture);
    const pool = captures.length > 0 && Math.random() < 0.6 ? captures : legal;
    return pool[Math.floor(Math.random() * pool.length)];
  }
  const depth = state.difficulty === 'hard' ? 3 : 2;
  const res = findBestMove<ChessState, ChessMove>({
    state,
    maxDepth: depth,
    timeBudgetMs: 420,
    maximizing: false, // AI plays Black
    getMoves: getLegalMoves,
    orderMoves: (_s, moves) =>
      [...moves].sort((a, b) => (b.capture ? PIECE_VALUE[b.capture] : 0) - (a.capture ? PIECE_VALUE[a.capture] : 0)),
    applyMove: (s, m) => applyChessMove(s, m, false),
    isTerminal: (s) => getLegalMoves(s).length === 0,
    evaluate: (s, rem) => {
      const m = getLegalMoves(s);
      if (m.length === 0) {
        if (inCheck(s.board, s.turn)) return s.turn === 'w' ? -99999 - rem : 99999 + rem;
        return 0;
      }
      return evaluateChess(s);
    },
    isMaximizingPlayer: (s) => s.turn === 'w',
  });
  return res.move ?? legal[0];
}

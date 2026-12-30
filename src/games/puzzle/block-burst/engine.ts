import { createPrng } from '@/shared/prng';

export const BOARD_SIZE = 8;

export interface BlockPiece {
  id: string;
  color: string;
  cells: Array<[number, number]>; // [dr, dc]
  placed: boolean;
}

export interface BlockBurstState {
  board: Array<Array<string | null>>; // 8x8 color hex or null
  tray: BlockPiece[];
  selectedIdx: number | null;
  score: number;
  targetScore: number;
  level: number;
  combo: number;
  moves: number;
  status: 'playing' | 'won' | 'gameover';
}

export const PIECE_SHAPES: ReadonlyArray<Array<[number, number]>> = [
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
];

const GEM_COLORS = ['#A855F7', '#00C8FF', '#22C55E', '#F59E0B', '#EC4899', '#3B82F6', '#F43F5E'];

export function createTray(seed?: number): BlockPiece[] {
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  return [0, 1, 2].map((i) => ({
    id: `p-${Date.now()}-${i}-${rng.nextInt(0, 99999)}`,
    color: rng.pick(GEM_COLORS),
    cells: rng.pick(PIECE_SHAPES),
    placed: false,
  }));
}

export function createBlockBurstState(level: number): BlockBurstState {
  const board = Array.from({ length: BOARD_SIZE }, () => new Array<string | null>(BOARD_SIZE).fill(null));
  return {
    board,
    tray: createTray(),
    selectedIdx: 0,
    score: 0,
    targetScore: 300 + (level - 1) * 180,
    level,
    combo: 0,
    moves: 0,
    status: 'playing',
  };
}

export function canPlacePiece(board: Array<Array<string | null>>, piece: BlockPiece, anchorR: number, anchorC: number): boolean {
  for (const [dr, dc] of piece.cells) {
    const r = anchorR + dr;
    const c = anchorC + dc;
    if (r < 0 || r >= BOARD_SIZE || c < 0 || c >= BOARD_SIZE) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function anyPieceFits(board: Array<Array<string | null>>, tray: BlockPiece[]): boolean {
  for (const piece of tray) {
    if (piece.placed) continue;
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (canPlacePiece(board, piece, r, c)) return true;
      }
    }
  }
  return false;
}

export function placePiece(
  state: BlockBurstState,
  pieceIdx: number,
  anchorR: number,
  anchorC: number
): { next: BlockBurstState; placed: boolean; clearedLines: number } {
  const piece = state.tray[pieceIdx];
  if (!piece || piece.placed || !canPlacePiece(state.board, piece, anchorR, anchorC)) {
    return { next: state, placed: false, clearedLines: 0 };
  }

  const board = state.board.map((row) => [...row]);
  for (const [dr, dc] of piece.cells) {
    board[anchorR + dr][anchorC + dc] = piece.color;
  }

  const fullRows: number[] = [];
  const fullCols: number[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    if (board[r].every((c) => c !== null)) fullRows.push(r);
  }
  for (let c = 0; c < BOARD_SIZE; c++) {
    if (board.every((row) => row[c] !== null)) fullCols.push(c);
  }

  for (const r of fullRows) {
    for (let c = 0; c < BOARD_SIZE; c++) board[r][c] = null;
  }
  for (const c of fullCols) {
    for (let r = 0; r < BOARD_SIZE; r++) board[r][c] = null;
  }

  const clearedLines = fullRows.length + fullCols.length;
  const combo = clearedLines > 0 ? state.combo + 1 : 0;
  const gained =
    piece.cells.length * 5 +
    (clearedLines > 0 ? clearedLines * 40 * clearedLines + (combo > 1 ? combo * 25 : 0) : 0);

  let tray = state.tray.map((p, i) => (i === pieceIdx ? { ...p, placed: true } : p));
  if (tray.every((p) => p.placed)) {
    tray = createTray();
  }

  const score = state.score + gained;
  const nextSelected = tray.findIndex((p) => !p.placed);
  let status: BlockBurstState['status'] = 'playing';
  if (score >= state.targetScore) {
    status = 'won';
  } else if (!anyPieceFits(board, tray)) {
    status = 'gameover';
  }

  return {
    next: {
      ...state,
      board,
      tray,
      selectedIdx: nextSelected === -1 ? null : nextSelected,
      score,
      combo,
      moves: state.moves + 1,
      status,
    },
    placed: true,
    clearedLines,
  };
}

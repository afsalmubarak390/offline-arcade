import { createPrng } from '@/shared/prng';

export const WOOD_BOARD_SIZE = 9;

export interface WoodPiece {
  id: string;
  cells: Array<[number, number]>;
  placed: boolean;
}

export interface WoodenBlocksState {
  board: number[][]; // 0 empty, 1 filled
  tray: WoodPiece[];
  selectedIdx: number | null;
  score: number;
  targetScore: number;
  level: number;
  streak: number;
  moves: number;
  status: 'playing' | 'won' | 'gameover';
}

const WOOD_SHAPES: ReadonlyArray<Array<[number, number]>> = [
  [[0, 0]],
  [[0, 0], [0, 1]],
  [[0, 0], [1, 0]],
  [[0, 0], [0, 1], [0, 2]],
  [[0, 0], [1, 0], [2, 0]],
  [[0, 0], [0, 1], [1, 0], [1, 1]],
  [[0, 0], [1, 0], [2, 0], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [1, 2]],
  [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 0], [0, 1], [0, 2], [0, 3]],
  [[0, 0], [1, 0], [2, 0], [3, 0]],
  [[0, 0], [1, 0], [1, 1]],
  [[0, 0], [0, 1], [1, 0], [2, 0]],
];

export function createWoodTray(seed?: number): WoodPiece[] {
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  return [0, 1, 2].map((i) => ({
    id: `w-${Date.now()}-${i}-${rng.nextInt(0, 99999)}`,
    cells: rng.pick(WOOD_SHAPES),
    placed: false,
  }));
}

export function createWoodenBlocksState(level: number): WoodenBlocksState {
  const board = Array.from({ length: WOOD_BOARD_SIZE }, () => new Array<number>(WOOD_BOARD_SIZE).fill(0));
  return {
    board,
    tray: createWoodTray(),
    selectedIdx: 0,
    score: 0,
    targetScore: 350 + (level - 1) * 200,
    level,
    streak: 0,
    moves: 0,
    status: 'playing',
  };
}

export function canPlaceWood(board: number[][], piece: WoodPiece, ar: number, ac: number): boolean {
  for (const [dr, dc] of piece.cells) {
    const r = ar + dr;
    const c = ac + dc;
    if (r < 0 || r >= WOOD_BOARD_SIZE || c < 0 || c >= WOOD_BOARD_SIZE) return false;
    if (board[r][c] !== 0) return false;
  }
  return true;
}

export function anyWoodFits(board: number[][], tray: WoodPiece[]): boolean {
  for (const p of tray) {
    if (p.placed) continue;
    for (let r = 0; r < WOOD_BOARD_SIZE; r++) {
      for (let c = 0; c < WOOD_BOARD_SIZE; c++) {
        if (canPlaceWood(board, p, r, c)) return true;
      }
    }
  }
  return false;
}

export function placeWoodPiece(
  state: WoodenBlocksState,
  pieceIdx: number,
  ar: number,
  ac: number
): { next: WoodenBlocksState; placed: boolean; clearedCount: number } {
  const piece = state.tray[pieceIdx];
  if (!piece || piece.placed || !canPlaceWood(state.board, piece, ar, ac)) {
    return { next: state, placed: false, clearedCount: 0 };
  }

  const board = state.board.map((row) => [...row]);
  for (const [dr, dc] of piece.cells) {
    board[ar + dr][ac + dc] = 1;
  }

  const toClear = new Set<string>();
  let clearedCount = 0;

  for (let r = 0; r < WOOD_BOARD_SIZE; r++) {
    if (board[r].every((v) => v === 1)) {
      clearedCount++;
      for (let c = 0; c < WOOD_BOARD_SIZE; c++) toClear.add(`${r},${c}`);
    }
  }
  for (let c = 0; c < WOOD_BOARD_SIZE; c++) {
    if (board.every((row) => row[c] === 1)) {
      clearedCount++;
      for (let r = 0; r < WOOD_BOARD_SIZE; r++) toClear.add(`${r},${c}`);
    }
  }
  for (let br = 0; br < 3; br++) {
    for (let bc = 0; bc < 3; bc++) {
      let full = true;
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          if (board[br * 3 + dr][bc * 3 + dc] === 0) full = false;
        }
      }
      if (full) {
        clearedCount++;
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) toClear.add(`${br * 3 + dr},${bc * 3 + dc}`);
        }
      }
    }
  }

  for (const key of toClear) {
    const [r, c] = key.split(',').map(Number);
    board[r][c] = 0;
  }

  const streak = clearedCount > 0 ? state.streak + 1 : 0;
  const gained = piece.cells.length * 4 + clearedCount * 35 * (streak > 0 ? streak : 1);
  let tray = state.tray.map((p, i) => (i === pieceIdx ? { ...p, placed: true } : p));
  if (tray.every((p) => p.placed)) tray = createWoodTray();

  const score = state.score + gained;
  const nextSelected = tray.findIndex((p) => !p.placed);
  const status: WoodenBlocksState['status'] =
    score >= state.targetScore ? 'won' : anyWoodFits(board, tray) ? 'playing' : 'gameover';

  return {
    next: {
      ...state,
      board,
      tray,
      selectedIdx: nextSelected === -1 ? null : nextSelected,
      score,
      streak,
      moves: state.moves + 1,
      status,
    },
    placed: true,
    clearedCount,
  };
}

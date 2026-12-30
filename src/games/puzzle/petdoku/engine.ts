import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export const PET_TOKENS = [
  { id: 1, icon: '🐶', name: 'Pup', color: '#F59E0B' },
  { id: 2, icon: '🐱', name: 'Cat', color: '#FB7185' },
  { id: 3, icon: '🐰', name: 'Bunny', color: '#A855F7' },
  { id: 4, icon: '🦊', name: 'Fox', color: '#F97316' },
  { id: 5, icon: '🐸', name: 'Frog', color: '#22C55E' },
  { id: 6, icon: '🐼', name: 'Panda', color: '#38BDF8' },
  { id: 7, icon: '🦁', name: 'Lion', color: '#EAB308' },
  { id: 8, icon: '🐨', name: 'Koala', color: '#94A3B8' },
  { id: 9, icon: '🐙', name: 'Octopus', color: '#EC4899' },
] as const;

export interface PetdokuState {
  size: number;
  boxR: number;
  boxC: number;
  solution: number[];
  board: number[];
  fixed: boolean[];
  selected: number | null;
  mistakes: number;
  hintsUsed: number;
  moves: number;
  solved: boolean;
  score: number;
  difficulty: Difficulty;
}

function canPlace(grid: number[], size: number, boxR: number, boxC: number, r: number, c: number, val: number): boolean {
  for (let i = 0; i < size; i++) {
    if (grid[r * size + i] === val || grid[i * size + c] === val) return false;
  }
  const sr = Math.floor(r / boxR) * boxR;
  const sc = Math.floor(c / boxC) * boxC;
  for (let dr = 0; dr < boxR; dr++) {
    for (let dc = 0; dc < boxC; dc++) {
      if (grid[(sr + dr) * size + (sc + dc)] === val) return false;
    }
  }
  return true;
}

export function createPetdokuState(difficulty: Difficulty, seed?: number): PetdokuState {
  const size = difficulty === 'hard' ? 9 : 6;
  const boxR = difficulty === 'hard' ? 3 : 2;
  const boxC = 3;
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  const solution = new Array<number>(size * size).fill(0);

  const vals = Array.from({ length: size }, (_, i) => i + 1);
  function solve(pos: number): boolean {
    if (pos >= size * size) return true;
    const r = Math.floor(pos / size);
    const c = pos % size;
    for (const v of rng.shuffle(vals)) {
      if (canPlace(solution, size, boxR, boxC, r, c, v)) {
        solution[pos] = v;
        if (solve(pos + 1)) return true;
        solution[pos] = 0;
      }
    }
    return false;
  }
  solve(0);

  const clues = difficulty === 'easy' ? 22 : difficulty === 'medium' ? 16 : 36;
  const board = [...solution];
  const indices = rng.shuffle(Array.from({ length: size * size }, (_, i) => i));
  for (let i = 0; i < size * size - clues; i++) {
    board[indices[i]] = 0;
  }
  return {
    size,
    boxR,
    boxC,
    solution,
    board,
    fixed: board.map((v) => v !== 0),
    selected: null,
    mistakes: 0,
    hintsUsed: 0,
    moves: 0,
    solved: false,
    score: 0,
    difficulty,
  };
}

export function getPetdokuConflicts(state: PetdokuState): Set<number> {
  const bad = new Set<number>();
  const { board, size, boxR, boxC } = state;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const v = board[idx];
      if (!v) continue;
      for (let i = 0; i < size; i++) {
        if (i !== c && board[r * size + i] === v) { bad.add(idx); bad.add(r * size + i); }
        if (i !== r && board[i * size + c] === v) { bad.add(idx); bad.add(i * size + c); }
      }
      const sr = Math.floor(r / boxR) * boxR;
      const sc = Math.floor(c / boxC) * boxC;
      for (let dr = 0; dr < boxR; dr++) {
        for (let dc = 0; dc < boxC; dc++) {
          const other = (sr + dr) * size + (sc + dc);
          if (other !== idx && board[other] === v) { bad.add(idx); bad.add(other); }
        }
      }
    }
  }
  return bad;
}

export function placePet(state: PetdokuState, tokenId: number): { next: PetdokuState; isError: boolean } {
  if (state.selected === null || state.fixed[state.selected] || state.solved) {
    return { next: state, isError: false };
  }
  const board = [...state.board];
  board[state.selected] = tokenId;
  const isError = tokenId !== 0 && tokenId !== state.solution[state.selected];
  const solved = tokenId !== 0 && board.every((v, i) => v === state.solution[i]);
  const mult = state.difficulty === 'hard' ? 2 : state.difficulty === 'medium' ? 1.5 : 1;
  const correct = board.filter((v, i) => !state.fixed[i] && v === state.solution[i]).length;
  const score = Math.max(0, Math.round(correct * 15 * mult + (solved ? 250 * mult : 0) - state.mistakes * 20 - state.hintsUsed * 25));
  return {
    next: {
      ...state,
      board,
      mistakes: state.mistakes + (isError ? 1 : 0),
      moves: state.moves + 1,
      solved,
      score,
    },
    isError,
  };
}

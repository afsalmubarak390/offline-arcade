import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export type ArrowDir = 'up' | 'down' | 'left' | 'right';

export interface PointerTile {
  id: number;
  r: number;
  c: number;
  dir: ArrowDir;
  cleared: boolean;
  color: string;
}

export interface PointersState {
  size: number;
  tiles: PointerTile[];
  lives: number;
  maxLives: number;
  moves: number;
  level: number;
  score: number;
  status: 'playing' | 'won' | 'lost';
  bumpedId: number | null;
}

const ARROW_DELTAS: Record<ArrowDir, [number, number]> = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
};

const TILE_COLORS = ['#14B8A6', '#00C8FF', '#7657FF', '#F59E0B', '#EC4899', '#22C55E'];

export function isUnblocked(tiles: PointerTile[], tile: PointerTile, size: number): boolean {
  if (tile.cleared) return false;
  const [dr, dc] = ARROW_DELTAS[tile.dir];
  let r = tile.r + dr;
  let c = tile.c + dc;
  while (r >= 0 && r < size && c >= 0 && c < size) {
    if (tiles.some((other) => !other.cleared && other.r === r && other.c === c)) {
      return false;
    }
    r += dr;
    c += dc;
  }
  return true;
}

export function createPointersState(level: number, difficulty: Difficulty): PointersState {
  const size = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 5 : 4;
  const rng = createPrng(`pointers-${difficulty}-${level}`);

  // Reverse-generate a guaranteed-solvable board:
  // Place tiles one at a time onto empty slots, choosing a direction that currently has a clear ray
  // to the edge relative to ALREADY-placed tiles. Clearing in reverse insertion order always works!
  const placed: PointerTile[] = [];
  const allCoords: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) allCoords.push([r, c]);
  }
  const order = rng.shuffle(allCoords);
  const dirs: ArrowDir[] = ['up', 'down', 'left', 'right'];
  let id = 1;

  for (const [r, c] of order) {
    const validDirs = dirs.filter((dir) => {
      const [dr, dc] = ARROW_DELTAS[dir];
      let nr = r + dr;
      let nc = c + dc;
      while (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        if (placed.some((t) => t.r === nr && t.c === nc)) return false;
        nr += dr;
        nc += dc;
      }
      return true;
    });
    if (validDirs.length === 0) continue;
    const dir = rng.pick(validDirs);
    placed.push({
      id: id++,
      r,
      c,
      dir,
      cleared: false,
      color: rng.pick(TILE_COLORS),
    });
  }

  return {
    size,
    tiles: placed,
    lives: 3,
    maxLives: 3,
    moves: 0,
    level,
    score: 0,
    status: 'playing',
    bumpedId: null,
  };
}

export function tapPointerTile(state: PointersState, tileId: number): { next: PointersState; escaped: boolean } {
  if (state.status !== 'playing') return { next: state, escaped: false };
  const tile = state.tiles.find((t) => t.id === tileId && !t.cleared);
  if (!tile) return { next: state, escaped: false };

  if (isUnblocked(state.tiles, tile, state.size)) {
    const tiles = state.tiles.map((t) => (t.id === tileId ? { ...t, cleared: true } : t));
    const remaining = tiles.filter((t) => !t.cleared).length;
    const won = remaining === 0;
    const bonus = won ? 150 + state.lives * 60 + state.level * 20 : 0;
    return {
      next: {
        ...state,
        tiles,
        moves: state.moves + 1,
        score: state.score + 20 + bonus,
        status: won ? 'won' : 'playing',
        bumpedId: null,
      },
      escaped: true,
    };
  }

  const lives = state.lives - 1;
  return {
    next: {
      ...state,
      lives,
      moves: state.moves + 1,
      status: lives <= 0 ? 'lost' : 'playing',
      bumpedId: tileId,
    },
    escaped: false,
  };
}

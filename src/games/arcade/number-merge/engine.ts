export const NM_LANES = 5;
export const NM_HEIGHT = 7;

export interface NumberMergeState {
  grid: number[][]; // [col][row] bottom = 0, top = NM_HEIGHT - 1 (0 = empty)
  current: number;
  next: number;
  score: number;
  moves: number;
  maxVal: number;
  combo: number;
  gameOver: boolean;
}

const SPAWN_POOL = [2, 2, 4, 4, 8, 16, 32];

function randomSpawn(maxVal: number): number {
  const cap = maxVal >= 512 ? SPAWN_POOL.length : maxVal >= 128 ? 6 : 4;
  return SPAWN_POOL[Math.floor(Math.random() * cap)];
}

export function createNumberMergeState(): NumberMergeState {
  return {
    grid: Array.from({ length: NM_LANES }, () => new Array<number>(NM_HEIGHT).fill(0)),
    current: 2,
    next: 4,
    score: 0,
    moves: 0,
    maxVal: 4,
    combo: 0,
    gameOver: false,
  };
}

function compactColumn(col: number[]): void {
  const nonZero = col.filter((v) => v > 0);
  while (nonZero.length < NM_HEIGHT) nonZero.push(0);
  for (let i = 0; i < NM_HEIGHT; i++) col[i] = nonZero[i];
}

export function dropInLane(state: NumberMergeState, lane: number): { next: NumberMergeState; dropped: boolean; merges: number } {
  if (state.gameOver || lane < 0 || lane >= NM_LANES) {
    return { next: state, dropped: false, merges: 0 };
  }
  const grid = state.grid.map((c) => [...c]);
  const col = grid[lane];
  const emptyRow = col.findIndex((v) => v === 0);
  if (emptyRow === -1) {
    return { next: state, dropped: false, merges: 0 };
  }

  col[emptyRow] = state.current;
  let score = state.score;
  let maxVal = Math.max(state.maxVal, state.current);
  let merges = 0;

  // Cascade merge loop
  let changed = true;
  while (changed) {
    changed = false;
    for (let c = 0; c < NM_LANES; c++) {
      for (let r = 0; r < NM_HEIGHT; r++) {
        const val = grid[c][r];
        if (!val) continue;
        // Check vertical merge below
        if (r > 0 && grid[c][r - 1] === val) {
          grid[c][r - 1] = val * 2;
          grid[c][r] = 0;
          score += val * 2;
          maxVal = Math.max(maxVal, val * 2);
          merges++;
          compactColumn(grid[c]);
          changed = true;
          break;
        }
        // Check horizontal neighbors
        const sameCols: number[] = [c];
        if (c > 0 && grid[c - 1][r] === val) sameCols.push(c - 1);
        if (c + 1 < NM_LANES && grid[c + 1][r] === val) sameCols.push(c + 1);
        if (sameCols.length > 1) {
          const factor = sameCols.length === 3 ? 4 : 2;
          grid[c][r] = val * factor;
          sameCols.forEach((sc) => { if (sc !== c) grid[sc][r] = 0; });
          score += val * factor;
          maxVal = Math.max(maxVal, val * factor);
          merges++;
          sameCols.forEach((sc) => compactColumn(grid[sc]));
          changed = true;
          break;
        }
      }
      if (changed) break;
    }
  }

  const gameOver = grid.every((c) => c[NM_HEIGHT - 1] !== 0);
  return {
    next: {
      grid,
      current: state.next,
      next: randomSpawn(maxVal),
      score,
      moves: state.moves + 1,
      maxVal,
      combo: merges,
      gameOver,
    },
    dropped: true,
    merges,
  };
}

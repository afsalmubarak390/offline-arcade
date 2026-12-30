import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export interface CrossSumsCell {
  type: 'black' | 'clue' | 'input';
  row: number;
  col: number;
  across?: number;
  down?: number;
  solution?: number;
  value?: number;
}

export interface CrossSumsRun {
  id: string;
  dir: 'across' | 'down';
  clueRow: number;
  clueCol: number;
  target: number;
  cells: Array<{ r: number; c: number }>;
}

export interface CrossSumsState {
  rows: number;
  cols: number;
  grid: CrossSumsCell[][];
  runs: CrossSumsRun[];
  selected: { r: number; c: number } | null;
  highlightedRunId: string | null;
  moves: number;
  hintsUsed: number;
  solved: boolean;
  score: number;
  difficulty: Difficulty;
}

// Verified Kakuro-style templates: '#' = blocked, '.' = fillable input cell
const TEMPLATES: Record<Difficulty, string[][]> = {
  easy: [
    ['#', '#', '#', '#'],
    ['#', '.', '.', '.'],
    ['#', '.', '.', '.'],
    ['#', '.', '.', '.'],
  ],
  medium: [
    ['#', '#', '#', '#', '#'],
    ['#', '.', '.', '#', '#'],
    ['#', '.', '.', '.', '.'],
    ['#', '#', '.', '.', '.'],
    ['#', '.', '.', '.', '#'],
  ],
  hard: [
    ['#', '#', '#', '#', '#', '#'],
    ['#', '.', '.', '.', '#', '#'],
    ['#', '.', '.', '.', '.', '#'],
    ['#', '#', '.', '.', '.', '.'],
    ['#', '.', '.', '.', '.', '#'],
    ['#', '#', '#', '.', '.', '.'],
  ],
};

function solveLatinFill(
  mask: boolean[][],
  rows: number,
  cols: number,
  rng: ReturnType<typeof createPrng>
): number[][] {
  const vals = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  const inputs: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (mask[r][c]) inputs.push({ r, c });
    }
  }

  function usedInRun(r: number, c: number, d: number): boolean {
    // Check horizontal contiguous run
    let lc = c - 1;
    while (lc >= 0 && mask[r][lc]) {
      if (vals[r][lc] === d) return true;
      lc--;
    }
    let rc = c + 1;
    while (rc < cols && mask[r][rc]) {
      if (vals[r][rc] === d) return true;
      rc++;
    }
    // Check vertical contiguous run
    let ur = r - 1;
    while (ur >= 0 && mask[ur][c]) {
      if (vals[ur][c] === d) return true;
      ur--;
    }
    let dr = r + 1;
    while (dr < rows && mask[dr][c]) {
      if (vals[dr][c] === d) return true;
      dr++;
    }
    return false;
  }

  function bt(idx: number): boolean {
    if (idx >= inputs.length) return true;
    const { r, c } = inputs[idx];
    const digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const d of digits) {
      if (!usedInRun(r, c, d)) {
        vals[r][c] = d;
        if (bt(idx + 1)) return true;
        vals[r][c] = 0;
      }
    }
    return false;
  }

  bt(0);
  return vals;
}

export function createCrossSumsState(difficulty: Difficulty, seed?: number): CrossSumsState {
  const template = TEMPLATES[difficulty];
  const rows = template.length;
  const cols = template[0].length;
  const mask = template.map((row) => row.map((ch) => ch === '.'));
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  const solution = solveLatinFill(mask, rows, cols, rng);

  const grid: CrossSumsCell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) =>
      mask[r][c]
        ? { type: 'input', row: r, col: c, solution: solution[r][c], value: 0 }
        : { type: 'black', row: r, col: c }
    )
  );

  const runs: CrossSumsRun[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (mask[r][c]) continue;
      // Across run starting right
      if (c + 1 < cols && mask[r][c + 1]) {
        const cells: Array<{ r: number; c: number }> = [];
        let sum = 0;
        let nc = c + 1;
        while (nc < cols && mask[r][nc]) {
          cells.push({ r, c: nc });
          sum += solution[r][nc];
          nc++;
        }
        grid[r][c].type = 'clue';
        grid[r][c].across = sum;
        runs.push({ id: `a-${r}-${c}`, dir: 'across', clueRow: r, clueCol: c, target: sum, cells });
      }
      // Down run starting below
      if (r + 1 < rows && mask[r + 1][c]) {
        const cells: Array<{ r: number; c: number }> = [];
        let sum = 0;
        let nr = r + 1;
        while (nr < rows && mask[nr][c]) {
          cells.push({ r: nr, c });
          sum += solution[nr][c];
          nr++;
        }
        grid[r][c].type = 'clue';
        grid[r][c].down = sum;
        runs.push({ id: `d-${r}-${c}`, dir: 'down', clueRow: r, clueCol: c, target: sum, cells });
      }
    }
  }

  return {
    rows,
    cols,
    grid,
    runs,
    selected: { r: 1, c: 1 },
    highlightedRunId: null,
    moves: 0,
    hintsUsed: 0,
    solved: false,
    score: 0,
    difficulty,
  };
}

export function evaluateRuns(state: CrossSumsState): { badRuns: Set<string>; satisfiedRuns: Set<string> } {
  const badRuns = new Set<string>();
  const satisfiedRuns = new Set<string>();
  for (const run of state.runs) {
    const vals = run.cells.map(({ r, c }) => state.grid[r][c].value ?? 0);
    const nonZero = vals.filter((v) => v > 0);
    const hasDup = new Set(nonZero).size !== nonZero.length;
    const sum = nonZero.reduce((a, b) => a + b, 0);
    const allFilled = nonZero.length === vals.length;
    if (hasDup || sum > run.target || (allFilled && sum !== run.target)) {
      badRuns.add(run.id);
    } else if (allFilled && sum === run.target) {
      satisfiedRuns.add(run.id);
    }
  }
  return { badRuns, satisfiedRuns };
}

function checkSolved(grid: CrossSumsCell[][], runs: CrossSumsRun[]): boolean {
  for (const run of runs) {
    const vals = run.cells.map(({ r, c }) => grid[r][c].value ?? 0);
    if (vals.some((v) => v <= 0 || v > 9)) return false;
    if (new Set(vals).size !== vals.length) return false;
    if (vals.reduce((a, b) => a + b, 0) !== run.target) return false;
  }
  return true;
}

export function setCrossSumValue(state: CrossSumsState, digit: number): CrossSumsState {
  if (!state.selected || state.solved) return state;
  const { r, c } = state.selected;
  const cell = state.grid[r][c];
  if (cell.type !== 'input') return state;
  const grid = state.grid.map((row) => row.map((item) => ({ ...item })));
  grid[r][c].value = digit;
  const solved = checkSolved(grid, state.runs);
  const { satisfiedRuns } = evaluateRuns({ ...state, grid });
  const diffMult = state.difficulty === 'hard' ? 2 : state.difficulty === 'medium' ? 1.5 : 1;
  const score = Math.max(
    0,
    Math.round(satisfiedRuns.size * 40 * diffMult + (solved ? 300 * diffMult : 0) - state.hintsUsed * 25)
  );
  return { ...state, grid, moves: state.moves + 1, solved, score };
}

export function hintCrossSum(state: CrossSumsState): CrossSumsState {
  if (state.solved) return state;
  let target = state.selected;
  if (!target || state.grid[target.r][target.c].type !== 'input' || state.grid[target.r][target.c].value === state.grid[target.r][target.c].solution) {
    target = null;
    for (let r = 0; r < state.rows && !target; r++) {
      for (let c = 0; c < state.cols && !target; c++) {
        const cell = state.grid[r][c];
        if (cell.type === 'input' && cell.value !== cell.solution) {
          target = { r, c };
        }
      }
    }
  }
  if (!target) return state;
  const sol = state.grid[target.r][target.c].solution ?? 1;
  const updated = setCrossSumValue({ ...state, selected: target, hintsUsed: state.hintsUsed + 1 }, sol);
  return updated;
}

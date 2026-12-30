export interface GridPoint {
  row: number;
  col: number;
}

export const DIRS_4: readonly GridPoint[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
] as const;

export const DIRS_8: readonly GridPoint[] = [
  { row: -1, col: -1 },
  { row: -1, col: 0 },
  { row: -1, col: 1 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
  { row: 1, col: -1 },
  { row: 1, col: 0 },
  { row: 1, col: 1 },
] as const;

export function createGrid<T>(
  rows: number,
  cols: number,
  fill: T | ((row: number, col: number) => T)
): T[][] {
  const isFn = typeof fill === 'function';
  const grid: T[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowArr: T[] = [];
    for (let c = 0; c < cols; c++) {
      rowArr.push(isFn ? (fill as (row: number, col: number) => T)(r, c) : fill);
    }
    grid.push(rowArr);
  }
  return grid;
}

export function cloneGrid<T>(grid: readonly (readonly T[])[]): T[][] {
  return grid.map((row) => [...row]);
}

export function inBounds(rows: number, cols: number, row: number, col: number): boolean {
  return row >= 0 && row < rows && col >= 0 && col < cols;
}

export function pointKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function getNeighbors(
  rows: number,
  cols: number,
  row: number,
  col: number,
  dirs: readonly GridPoint[] = DIRS_4
): GridPoint[] {
  const result: GridPoint[] = [];
  for (const d of dirs) {
    const nr = row + d.row;
    const nc = col + d.col;
    if (inBounds(rows, cols, nr, nc)) {
      result.push({ row: nr, col: nc });
    }
  }
  return result;
}

export function bfsPath<T>(
  grid: readonly (readonly T[])[],
  start: GridPoint,
  goal: GridPoint,
  isWalkable: (cell: T, row: number, col: number) => boolean,
  dirs: readonly GridPoint[] = DIRS_4
): GridPoint[] | null {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  if (!inBounds(rows, cols, start.row, start.col) || !inBounds(rows, cols, goal.row, goal.col)) {
    return null;
  }
  if (start.row === goal.row && start.col === goal.col) {
    return [start];
  }

  const queue: GridPoint[] = [start];
  const visited = new Set<string>([pointKey(start.row, start.col)]);
  const parent = new Map<string, GridPoint>();

  let head = 0;
  while (head < queue.length) {
    const current = queue[head++];
    for (const d of dirs) {
      const nr = current.row + d.row;
      const nc = current.col + d.col;
      if (!inBounds(rows, cols, nr, nc)) continue;
      const key = pointKey(nr, nc);
      if (visited.has(key)) continue;
      const isGoal = nr === goal.row && nc === goal.col;
      if (!isGoal && !isWalkable(grid[nr][nc], nr, nc)) continue;
      if (isGoal && !isWalkable(grid[nr][nc], nr, nc)) continue;

      visited.add(key);
      parent.set(key, current);
      if (isGoal) {
        const path: GridPoint[] = [{ row: nr, col: nc }];
        let cur: GridPoint | undefined = current;
        while (cur) {
          path.push(cur);
          cur = parent.get(pointKey(cur.row, cur.col));
        }
        path.reverse();
        return path;
      }
      queue.push({ row: nr, col: nc });
    }
  }

  return null;
}

export function floodFill<T>(
  grid: readonly (readonly T[])[],
  start: GridPoint,
  matches: (cell: T, row: number, col: number) => boolean,
  dirs: readonly GridPoint[] = DIRS_4
): GridPoint[] {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  if (!inBounds(rows, cols, start.row, start.col)) return [];
  if (!matches(grid[start.row][start.col], start.row, start.col)) return [];

  const result: GridPoint[] = [];
  const stack: GridPoint[] = [start];
  const visited = new Set<string>([pointKey(start.row, start.col)]);

  while (stack.length > 0) {
    const cur = stack.pop()!;
    result.push(cur);
    for (const d of dirs) {
      const nr = cur.row + d.row;
      const nc = cur.col + d.col;
      if (!inBounds(rows, cols, nr, nc)) continue;
      const key = pointKey(nr, nc);
      if (visited.has(key)) continue;
      if (!matches(grid[nr][nc], nr, nc)) continue;
      visited.add(key);
      stack.push({ row: nr, col: nc });
    }
  }

  return result;
}

export function rotateMatrix90<T>(
  matrix: readonly (readonly T[])[],
  clockwise = true
): T[][] {
  const rows = matrix.length;
  const cols = rows > 0 ? matrix[0].length : 0;
  const out = createGrid<T>(cols, rows, (r, c) =>
    clockwise ? matrix[rows - 1 - c][r] : matrix[c][cols - 1 - r]
  );
  return out;
}

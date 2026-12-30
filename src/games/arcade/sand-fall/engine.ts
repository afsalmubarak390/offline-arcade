export const SF_COLS = 80;
export const SF_ROWS = 100;

// Cell types: 0 empty, 1 sand, 2 static obstacle, 3 player-drawn wall
export interface SandFallState {
  grid: Uint8Array;
  emitterX: number;
  bucketX: number; // left edge of bucket
  bucketW: number;
  collected: number;
  goal: number;
  spawned: number;
  maxSpawn: number;
  level: number;
  tool: 'draw' | 'erase';
  status: 'playing' | 'won' | 'lost';
}

export function createSandFallState(level: number): SandFallState {
  const grid = new Uint8Array(SF_COLS * SF_ROWS);
  const emitterX = 18 + ((level * 13) % 44);
  const bucketW = 18;
  const bucketX = (emitterX < 40 ? 48 : 12) + (level % 6);

  // Add static obstacle shelves so player must draw clever funnels/ramps
  const shelfY = 34 + (level % 3) * 8;
  for (let x = emitterX - 10; x <= emitterX + 10; x++) {
    if (x >= 0 && x < SF_COLS) grid[shelfY * SF_COLS + x] = 2;
  }
  if (level >= 2) {
    const midY = 62;
    const midX = Math.floor((emitterX + bucketX) / 2);
    for (let x = midX - 8; x <= midX + 8; x++) {
      if (x >= 0 && x < SF_COLS) grid[midY * SF_COLS + x] = 2;
    }
  }

  // Bucket walls along bottom
  for (let y = SF_ROWS - 12; y < SF_ROWS; y++) {
    if (bucketX >= 0) grid[y * SF_COLS + bucketX] = 2;
    if (bucketX + bucketW < SF_COLS) grid[y * SF_COLS + bucketX + bucketW] = 2;
  }

  return {
    grid,
    emitterX,
    bucketX,
    bucketW,
    collected: 0,
    goal: Math.min(260, 120 + level * 10),
    spawned: 0,
    maxSpawn: 520 + level * 15,
    level,
    tool: 'draw',
    status: 'playing',
  };
}

export function paintWall(state: SandFallState, gx: number, gy: number, radius = 2): void {
  const val = state.tool === 'draw' ? 3 : 0;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx * dx + dy * dy > radius * radius) continue;
      const x = gx + dx;
      const y = gy + dy;
      if (x < 0 || x >= SF_COLS || y < 8 || y >= SF_ROWS - 14) continue;
      const cur = state.grid[y * SF_COLS + x];
      if (val === 3 && cur === 0) state.grid[y * SF_COLS + x] = 3;
      else if (val === 0 && cur === 3) state.grid[y * SF_COLS + x] = 0;
    }
  }
}

export function stepSandFall(state: SandFallState): 'none' | 'won' | 'lost' {
  if (state.status !== 'playing') return 'none';
  const g = state.grid;

  // Spawn up to 3 sand grains per tick from emitter
  for (let k = 0; k < 2; k++) {
    if (state.spawned < state.maxSpawn) {
      const sx = state.emitterX + Math.floor(Math.random() * 5) - 2;
      if (sx >= 0 && sx < SF_COLS && g[3 * SF_COLS + sx] === 0) {
        g[3 * SF_COLS + sx] = 1;
        state.spawned++;
      }
    }
  }

  // Cellular automata update bottom -> top
  for (let y = SF_ROWS - 2; y >= 0; y--) {
    const leftToRight = Math.random() < 0.5;
    for (let i = 0; i < SF_COLS; i++) {
      const x = leftToRight ? i : SF_COLS - 1 - i;
      const idx = y * SF_COLS + x;
      if (g[idx] !== 1) continue;

      const below = (y + 1) * SF_COLS + x;
      if (g[below] === 0) {
        g[below] = 1;
        g[idx] = 0;
      } else {
        const dir = Math.random() < 0.5 ? -1 : 1;
        const x1 = x + dir;
        const x2 = x - dir;
        if (x1 >= 0 && x1 < SF_COLS && g[(y + 1) * SF_COLS + x1] === 0) {
          g[(y + 1) * SF_COLS + x1] = 1;
          g[idx] = 0;
        } else if (x2 >= 0 && x2 < SF_COLS && g[(y + 1) * SF_COLS + x2] === 0) {
          g[(y + 1) * SF_COLS + x2] = 1;
          g[idx] = 0;
        }
      }
    }
  }

  // Check sand entering bucket bottom zone
  for (let x = state.bucketX + 1; x < state.bucketX + state.bucketW; x++) {
    const bottomIdx = (SF_ROWS - 2) * SF_COLS + x;
    if (g[bottomIdx] === 1) {
      g[bottomIdx] = 0;
      state.collected++;
    }
  }
  // Remove sand falling outside bucket along bottom row
  for (let x = 0; x < SF_COLS; x++) {
    if (x <= state.bucketX || x >= state.bucketX + state.bucketW) {
      g[(SF_ROWS - 2) * SF_COLS + x] = 0;
    }
  }

  if (state.collected >= state.goal) {
    state.status = 'won';
    return 'won';
  }
  if (state.spawned >= state.maxSpawn) {
    let remaining = 0;
    for (let i = 0; i < g.length; i++) if (g[i] === 1) remaining++;
    if (remaining === 0) {
      state.status = state.collected >= state.goal ? 'won' : 'lost';
      return state.status;
    }
  }
  return 'none';
}

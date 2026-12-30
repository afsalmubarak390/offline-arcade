export const FM_W = 320;
export const FM_H = 420;
export const DANGER_Y = 74;

export const FRUIT_TIERS = [
  { r: 12, color: '#EF4444', label: '🍒', pts: 2 },
  { r: 16, color: '#F43F5E', label: '🍓', pts: 4 },
  { r: 20, color: '#A855F7', label: '🍇', pts: 8 },
  { r: 24, color: '#F59E0B', label: '🍋', pts: 16 },
  { r: 29, color: '#F97316', label: '🍊', pts: 32 },
  { r: 34, color: '#DC2626', label: '🍎', pts: 64 },
  { r: 39, color: '#84CC16', label: '🍐', pts: 128 },
  { r: 44, color: '#FB7185', label: '🍑', pts: 256 },
  { r: 49, color: '#EAB308', label: '🍍', pts: 512 },
  { r: 55, color: '#10B981', label: '🍈', pts: 1024 },
  { r: 62, color: '#16A34A', label: '🍉', pts: 2048 },
] as const;

export interface FruitBody {
  id: number;
  tier: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  age: number;
}

export interface FruitMergeState {
  fruits: FruitBody[];
  aimX: number;
  currentTier: number;
  nextTier: number;
  score: number;
  combo: number;
  nextId: number;
  cooldownSec: number;
  dangerTimer: number;
  gameOver: boolean;
}

function randomDropTier(): number {
  return Math.floor(Math.random() * 4);
}

export function createFruitMergeState(): FruitMergeState {
  return {
    fruits: [],
    aimX: FM_W / 2,
    currentTier: randomDropTier(),
    nextTier: randomDropTier(),
    score: 0,
    combo: 0,
    nextId: 1,
    cooldownSec: 0,
    dangerTimer: 0,
    gameOver: false,
  };
}

export function dropFruit(state: FruitMergeState): FruitMergeState {
  if (state.gameOver || state.cooldownSec > 0) return state;
  const spec = FRUIT_TIERS[state.currentTier];
  const x = Math.max(spec.r + 4, Math.min(FM_W - spec.r - 4, state.aimX));
  const newFruit: FruitBody = {
    id: state.nextId,
    tier: state.currentTier,
    x,
    y: 42,
    vx: 0,
    vy: 20,
    r: spec.r,
    age: 0,
  };
  return {
    ...state,
    fruits: [...state.fruits, newFruit],
    currentTier: state.nextTier,
    nextTier: randomDropTier(),
    nextId: state.nextId + 1,
    cooldownSec: 0.42,
  };
}

export function stepFruitMerge(state: FruitMergeState, dtSec: number): { next: FruitMergeState; merged: boolean; overflow: boolean } {
  if (state.gameOver) return { next: state, merged: false, overflow: false };
  const g = 580;
  const fruits = state.fruits.map((f) => ({
    ...f,
    vy: f.vy + g * dtSec,
    x: f.x + f.vx * dtSec,
    y: f.y + f.vy * dtSec,
    vx: f.vx * 0.99,
    age: f.age + dtSec,
  }));

  let merged = false;
  let score = state.score;
  let nextId = state.nextId;
  const removed = new Set<number>();
  const spawned: FruitBody[] = [];

  // Wall constraints & pairwise collisions / merges
  for (let pass = 0; pass < 3; pass++) {
    for (const f of fruits) {
      if (f.x - f.r < 0) { f.x = f.r; f.vx = Math.abs(f.vx) * 0.35; }
      if (f.x + f.r > FM_W) { f.x = FM_W - f.r; f.vx = -Math.abs(f.vx) * 0.35; }
      if (f.y + f.r > FM_H) { f.y = FM_H - f.r; f.vy = -Math.abs(f.vy) * 0.2; f.vx *= 0.9; }
    }

    for (let i = 0; i < fruits.length; i++) {
      if (removed.has(fruits[i].id)) continue;
      for (let j = i + 1; j < fruits.length; j++) {
        if (removed.has(fruits[j].id)) continue;
        const a = fruits[i];
        const b = fruits[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        const minDist = a.r + b.r;
        if (dist < minDist && dist > 0.0001) {
          if (pass === 0 && a.tier === b.tier && a.tier < FRUIT_TIERS.length - 1) {
            removed.add(a.id);
            removed.add(b.id);
            const nt = a.tier + 1;
            const spec = FRUIT_TIERS[nt];
            spawned.push({
              id: nextId++,
              tier: nt,
              x: (a.x + b.x) / 2,
              y: (a.y + b.y) / 2,
              vx: (a.vx + b.vx) * 0.3,
              vy: -90,
              r: spec.r,
              age: 0,
            });
            score += spec.pts;
            merged = true;
            break;
          }
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          const relVx = b.vx - a.vx;
          const relVy = b.vy - a.vy;
          const vn = relVx * nx + relVy * ny;
          if (vn < 0) {
            const imp = vn * 0.55;
            a.vx += imp * nx;
            a.vy += imp * ny;
            b.vx -= imp * nx;
            b.vy -= imp * ny;
          }
        }
      }
    }
  }

  const finalFruits = [...fruits.filter((f) => !removed.has(f.id)), ...spawned];
  const inDanger = finalFruits.some((f) => f.age > 1.2 && f.y - f.r < DANGER_Y);
  const dangerTimer = inDanger ? state.dangerTimer + dtSec : 0;
  const overflow = dangerTimer >= 1.8;

  return {
    next: {
      ...state,
      fruits: finalFruits,
      score,
      nextId,
      cooldownSec: Math.max(0, state.cooldownSec - dtSec),
      dangerTimer,
      gameOver: overflow,
    },
    merged,
    overflow,
  };
}

import type { Difficulty } from '@/core/types';

export const SNAKE_COLS = 18;
export const SNAKE_ROWS = 18;

export type SnakeDir = 'up' | 'down' | 'left' | 'right';
export interface Point { x: number; y: number }

export interface SnakeState {
  snake: Point[];
  dir: SnakeDir;
  pendingDir: SnakeDir;
  food: Point;
  bonus: { pos: Point; ttl: number } | null;
  score: number;
  speedMs: number;
  wrapEdges: boolean;
  started: boolean;
  gameOver: boolean;
  eaten: number;
  difficulty: Difficulty;
}

function randomEmpty(snake: Point[], exclude?: Point): Point {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  if (exclude) occupied.add(`${exclude.x},${exclude.y}`);
  for (let attempt = 0; attempt < 200; attempt++) {
    const p = {
      x: Math.floor(Math.random() * SNAKE_COLS),
      y: Math.floor(Math.random() * SNAKE_ROWS),
    };
    if (!occupied.has(`${p.x},${p.y}`)) return p;
  }
  return { x: 0, y: 0 };
}

export function createSnakeState(difficulty: Difficulty): SnakeState {
  const snake: Point[] = [
    { x: 9, y: 9 },
    { x: 8, y: 9 },
    { x: 7, y: 9 },
  ];
  return {
    snake,
    dir: 'right',
    pendingDir: 'right',
    food: randomEmpty(snake),
    bonus: null,
    score: 0,
    speedMs: difficulty === 'hard' ? 140 : difficulty === 'medium' ? 185 : 220,
    wrapEdges: difficulty === 'easy',
    started: false,
    gameOver: false,
    eaten: 0,
    difficulty,
  };
}

const OPPOSITE: Record<SnakeDir, SnakeDir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

export function queueDirection(state: SnakeState, dir: SnakeDir): SnakeState {
  if (OPPOSITE[state.dir] === dir) return { ...state, started: true };
  return { ...state, pendingDir: dir, started: true };
}

export function stepSnake(state: SnakeState): { next: SnakeState; event: 'none' | 'eat' | 'bonus' | 'crash' } {
  if (!state.started || state.gameOver) return { next: state, event: 'none' };
  const dir = state.pendingDir;
  const head = state.snake[0];
  let nx = head.x + (dir === 'right' ? 1 : dir === 'left' ? -1 : 0);
  let ny = head.y + (dir === 'down' ? 1 : dir === 'up' ? -1 : 0);

  if (state.wrapEdges) {
    nx = (nx + SNAKE_COLS) % SNAKE_COLS;
    ny = (ny + SNAKE_ROWS) % SNAKE_ROWS;
  } else if (nx < 0 || nx >= SNAKE_COLS || ny < 0 || ny >= SNAKE_ROWS) {
    return { next: { ...state, dir, gameOver: true }, event: 'crash' };
  }

  const ateFood = nx === state.food.x && ny === state.food.y;
  const ateBonus = state.bonus !== null && nx === state.bonus.pos.x && ny === state.bonus.pos.y;
  const checkBody = ateFood ? state.snake : state.snake.slice(0, -1);
  if (checkBody.some((p) => p.x === nx && p.y === ny)) {
    return { next: { ...state, dir, gameOver: true }, event: 'crash' };
  }

  const snake = [{ x: nx, y: ny }, ...state.snake];
  if (!ateFood) snake.pop();

  let food = state.food;
  let score = state.score;
  let eaten = state.eaten;
  let speedMs = state.speedMs;
  let bonus = state.bonus ? { ...state.bonus, ttl: state.bonus.ttl - 1 } : null;
  if (bonus && bonus.ttl <= 0) bonus = null;

  let event: 'none' | 'eat' | 'bonus' | 'crash' = 'none';
  if (ateFood) {
    food = randomEmpty(snake, bonus?.pos);
    score += 10;
    eaten += 1;
    speedMs = Math.max(70, speedMs - 3);
    event = 'eat';
    if (!bonus && eaten % 5 === 0) {
      bonus = { pos: randomEmpty(snake, food), ttl: 35 };
    }
  }
  if (ateBonus) {
    score += 35;
    bonus = null;
    event = 'bonus';
  }

  return {
    next: { ...state, snake, dir, food, bonus, score, eaten, speedMs },
    event,
  };
}

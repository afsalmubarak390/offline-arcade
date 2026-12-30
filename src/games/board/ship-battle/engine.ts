import type { Difficulty, PlayMode } from '@/core/types';
import { createPrng } from '@/shared/prng';

export const GRID_N = 10;
export const SHIP_SIZES = [5, 4, 3, 3, 2] as const;

export interface Ship {
  id: number;
  name: string;
  size: number;
  cells: number[]; // flat indices 0..99
  hits: number;
}

export interface PlayerBoard {
  ships: Ship[];
  shots: Array<'none' | 'miss' | 'hit' | 'sunk'>; // shots FIRED AT this board (100)
}

export interface ShipBattleState {
  phase: 'setup' | 'battle' | 'over';
  setupPlayer: 0 | 1;
  boards: [PlayerBoard, PlayerBoard];
  turn: 0 | 1;
  winner: 0 | 1 | null;
  moves: number;
  lastMessage: string;
  privacyCurtain: boolean;
  aiTargetQueue: number[];
  mode: PlayMode;
  difficulty: Difficulty;
}

const SHIP_NAMES = ['Carrier', 'Battleship', 'Cruiser', 'Submarine', 'Destroyer'] as const;

function emptyBoard(): PlayerBoard {
  return { ships: [], shots: new Array(GRID_N * GRID_N).fill('none') };
}

export function generateRandomFleet(seed?: number): PlayerBoard {
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  const occupied = new Set<number>();
  const ships: Ship[] = [];

  SHIP_SIZES.forEach((size, idx) => {
    let placed = false;
    while (!placed) {
      const horiz = rng.chance(0.5);
      const r = rng.nextInt(0, horiz ? GRID_N - 1 : GRID_N - size);
      const c = rng.nextInt(0, horiz ? GRID_N - size : GRID_N - 1);
      const cells: number[] = [];
      let clash = false;
      for (let k = 0; k < size; k++) {
        const sq = (r + (horiz ? 0 : k)) * GRID_N + (c + (horiz ? k : 0));
        if (occupied.has(sq)) { clash = true; break; }
        cells.push(sq);
      }
      if (!clash) {
        cells.forEach((sq) => occupied.add(sq));
        ships.push({ id: idx, name: SHIP_NAMES[idx], size, cells, hits: 0 });
        placed = true;
      }
    }
  });
  return { ships, shots: new Array(GRID_N * GRID_N).fill('none') };
}

export function createShipBattleState(difficulty: Difficulty, mode: PlayMode): ShipBattleState {
  return {
    phase: 'battle',
    setupPlayer: 0,
    boards: [generateRandomFleet(Date.now() + 11), generateRandomFleet(Date.now() + 97)],
    turn: 0,
    winner: null,
    moves: 0,
    lastMessage: 'Fleet deployed! Tap enemy radar to fire.',
    privacyCurtain: false,
    aiTargetQueue: [],
    mode,
    difficulty,
  };
}

export function randomizePlayerFleet(state: ShipBattleState, player: 0 | 1): ShipBattleState {
  const boards: [PlayerBoard, PlayerBoard] = [state.boards[0], state.boards[1]];
  boards[player] = generateRandomFleet();
  return { ...state, boards, lastMessage: 'Fleet shuffled! Tap enemy radar to fire.' };
}

export function fireShot(state: ShipBattleState, sq: number): { next: ShipBattleState; result: 'miss' | 'hit' | 'sunk' | 'invalid' } {
  if (state.phase !== 'battle' || state.winner !== null) return { next: state, result: 'invalid' };
  const attacker = state.turn;
  const defender: 0 | 1 = attacker === 0 ? 1 : 0;
  const defBoard = state.boards[defender];
  if (defBoard.shots[sq] !== 'none') return { next: state, result: 'invalid' };

  const shots = [...defBoard.shots];
  const ships = defBoard.ships.map((s) => ({ ...s, cells: [...s.cells] }));
  const hitShip = ships.find((s) => s.cells.includes(sq));
  let result: 'miss' | 'hit' | 'sunk' = 'miss';
  let msg = '';
  let aiTargetQueue = [...state.aiTargetQueue];

  if (!hitShip) {
    shots[sq] = 'miss';
    msg = `${attacker === 0 ? 'Player 1' : state.mode === 'vs-ai' ? 'AI' : 'Player 2'} missed.`;
  } else {
    hitShip.hits++;
    shots[sq] = 'hit';
    if (hitShip.hits >= hitShip.size) {
      result = 'sunk';
      hitShip.cells.forEach((c) => { shots[c] = 'sunk'; });
      msg = `Sunk enemy ${hitShip.name}!`;
    } else {
      result = 'hit';
      msg = `Direct hit!`;
    }
    if (attacker === 1 && state.mode === 'vs-ai') {
      const r = Math.floor(sq / GRID_N);
      const c = sq % GRID_N;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < GRID_N && nc >= 0 && nc < GRID_N) {
          const nsq = nr * GRID_N + nc;
          if (shots[nsq] === 'none' && !aiTargetQueue.includes(nsq)) aiTargetQueue.push(nsq);
        }
      }
    }
  }

  const nextBoards: [PlayerBoard, PlayerBoard] = [state.boards[0], state.boards[1]];
  nextBoards[defender] = { ships, shots };

  const allSunk = ships.every((s) => s.hits >= s.size);
  const nextTurn: 0 | 1 = result === 'miss' ? defender : attacker;

  return {
    next: {
      ...state,
      boards: nextBoards,
      phase: allSunk ? 'over' : 'battle',
      winner: allSunk ? attacker : null,
      turn: allSunk ? attacker : nextTurn,
      moves: state.moves + 1,
      lastMessage: allSunk ? `All ships sunk! ${attacker === 0 ? 'Player 1' : 'Player 2'} wins!` : msg,
      aiTargetQueue,
      privacyCurtain: state.mode === 'pass-and-play' && !allSunk && nextTurn !== attacker,
    },
    result,
  };
}

export function chooseAiShot(state: ShipBattleState): number {
  const playerBoard = state.boards[0];
  const valid = (sq: number) => playerBoard.shots[sq] === 'none';

  // Target mode on Medium/Hard
  if (state.difficulty !== 'easy') {
    const queued = state.aiTargetQueue.filter(valid);
    if (queued.length > 0) return queued[0];
  }

  const candidates: number[] = [];
  for (let i = 0; i < 100; i++) {
    if (!valid(i)) continue;
    if (state.difficulty === 'hard') {
      // Checkerboard parity hunt cuts shots in half!
      const r = Math.floor(i / GRID_N);
      const c = i % GRID_N;
      if ((r + c) % 2 === 0) candidates.push(i);
    } else {
      candidates.push(i);
    }
  }
  const pool = candidates.length > 0 ? candidates : Array.from({ length: 100 }, (_, i) => i).filter(valid);
  return pool[Math.floor(Math.random() * pool.length)];
}

export function countSunk(board: PlayerBoard): number {
  return board.ships.filter((s) => s.hits >= s.size).length;
}

export { emptyBoard };

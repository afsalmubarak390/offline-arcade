import type { Difficulty, PlayMode } from '@/core/types';
import { findBestMove } from '@/shared/ai/minimax';

// Kalah board: indices 0..5 = P1 pits (bottom L->R), 6 = P1 store
// indices 7..12 = P2 pits (top R->L), 13 = P2 store
export interface MancalaState {
  pits: number[]; // length 14
  turn: 1 | 2;
  winner: 1 | 2 | 'draw' | null;
  moves: number;
  lastMessage: string;
  mode: PlayMode;
  difficulty: Difficulty;
}

export function createMancalaState(difficulty: Difficulty, mode: PlayMode): MancalaState {
  return {
    pits: [4, 4, 4, 4, 4, 4, 0, 4, 4, 4, 4, 4, 4, 0],
    turn: 1,
    winner: null,
    moves: 0,
    lastMessage: 'Pick any pit on your side to sow stones counter-clockwise.',
    mode,
    difficulty,
  };
}

export function getLegalPits(state: MancalaState): number[] {
  const start = state.turn === 1 ? 0 : 7;
  const out: number[] = [];
  for (let i = start; i < start + 6; i++) {
    if (state.pits[i] > 0) out.push(i);
  }
  return out;
}

export function sowPit(state: MancalaState, pitIdx: number): MancalaState {
  if (state.winner) return state;
  const isP1 = state.turn === 1;
  if (isP1 && (pitIdx < 0 || pitIdx > 5)) return state;
  if (!isP1 && (pitIdx < 7 || pitIdx > 12)) return state;
  if (state.pits[pitIdx] === 0) return state;

  const pits = [...state.pits];
  let stones = pits[pitIdx];
  pits[pitIdx] = 0;
  const ownStore = isP1 ? 6 : 13;
  const oppStore = isP1 ? 13 : 6;
  let cur = pitIdx;

  while (stones > 0) {
    cur = (cur + 1) % 14;
    if (cur === oppStore) continue;
    pits[cur] += 1;
    stones--;
  }

  let extraTurn = cur === ownStore;
  let msg = extraTurn ? `Extra turn for ${isP1 ? 'Player 1' : 'Player 2'}!` : '';

  // Capture rule
  const onOwnSide = isP1 ? cur >= 0 && cur <= 5 : cur >= 7 && cur <= 12;
  if (onOwnSide && pits[cur] === 1) {
    const opp = 12 - cur;
    if (pits[opp] > 0) {
      const captured = pits[opp] + 1;
      pits[ownStore] += captured;
      pits[opp] = 0;
      pits[cur] = 0;
      msg = `Captured ${captured} stones!`;
    }
  }

  // Check game end
  const p1Empty = pits.slice(0, 6).every((v) => v === 0);
  const p2Empty = pits.slice(7, 13).every((v) => v === 0);
  let winner: MancalaState['winner'] = null;
  if (p1Empty || p2Empty) {
    for (let i = 0; i < 6; i++) { pits[6] += pits[i]; pits[i] = 0; }
    for (let i = 7; i < 13; i++) { pits[13] += pits[i]; pits[i] = 0; }
    winner = pits[6] > pits[13] ? 1 : pits[13] > pits[6] ? 2 : 'draw';
    extraTurn = false;
    msg = winner === 'draw' ? 'Tie game!' : `Player ${winner} wins ${pits[6]}–${pits[13]}!`;
  }

  return {
    ...state,
    pits,
    turn: extraTurn ? state.turn : state.turn === 1 ? 2 : 1,
    winner,
    moves: state.moves + 1,
    lastMessage: msg || `${extraTurn ? 'Same' : 'Next'} player to sow.`,
  };
}

export function chooseAiPit(state: MancalaState): number | null {
  const legal = getLegalPits(state);
  if (legal.length === 0) return null;
  if (state.difficulty === 'easy') return legal[Math.floor(Math.random() * legal.length)];
  const depth = state.difficulty === 'hard' ? 5 : 3;
  const result = findBestMove<MancalaState, number>({
    state,
    maxDepth: depth,
    timeBudgetMs: 250,
    maximizing: true, // AI is P2
    getMoves: getLegalPits,
    applyMove: sowPit,
    isTerminal: (s) => s.winner !== null,
    evaluate: (s) => {
      const diff = s.pits[13] - s.pits[6];
      const sideDiff =
        s.pits.slice(7, 13).reduce((a, b) => a + b, 0) -
        s.pits.slice(0, 6).reduce((a, b) => a + b, 0);
      return diff * 10 + sideDiff * 0.5;
    },
    isMaximizingPlayer: (s) => s.turn === 2,
  });
  return result.move ?? legal[0];
}

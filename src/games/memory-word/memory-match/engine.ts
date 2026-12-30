import type { Difficulty, PlayMode } from '@/core/types';
import { createPrng } from '@/shared/prng';

export interface MemoryCard {
  id: number;
  pairId: number;
  symbol: string;
  color: string;
  flipped: boolean;
  matched: boolean;
}

export interface MemoryMatchState {
  cards: MemoryCard[];
  cols: number;
  flippedIds: number[];
  turn: 0 | 1;
  pairsFound: [number, number];
  moves: number;
  streak: number;
  score: number;
  locked: boolean;
  winner: 0 | 1 | 'draw' | null;
  mode: PlayMode;
  difficulty: Difficulty;
}

const SYMBOLS = [
  { s: '🚀', c: '#7657FF' }, { s: '🌟', c: '#F59E0B' },
  { s: '🎧', c: '#00C8FF' }, { s: '🎮', c: '#22C55E' },
  { s: '🔥', c: '#EF4444' }, { s: '💎', c: '#38BDF8' },
  { s: '🍀', c: '#10B981' }, { s: '⚡', c: '#EAB308' },
  { s: '🎯', c: '#EC4899' }, { s: '🧩', c: '#A855F7' },
];

export function createMemoryMatchState(difficulty: Difficulty, mode: PlayMode): MemoryMatchState {
  const pairCount = difficulty === 'hard' ? 10 : difficulty === 'medium' ? 8 : 6;
  const cols = difficulty === 'hard' ? 5 : 4;
  const rng = createPrng(Date.now() ^ Math.floor(Math.random() * 1e9));
  const raw: Array<{ pairId: number; symbol: string; color: string }> = [];
  for (let i = 0; i < pairCount; i++) {
    const item = SYMBOLS[i];
    raw.push({ pairId: i, symbol: item.s, color: item.c });
    raw.push({ pairId: i, symbol: item.s, color: item.c });
  }
  const shuffled = rng.shuffle(raw);
  return {
    cards: shuffled.map((x, idx) => ({ id: idx, ...x, flipped: false, matched: false })),
    cols,
    flippedIds: [],
    turn: 0,
    pairsFound: [0, 0],
    moves: 0,
    streak: 0,
    score: 0,
    locked: false,
    winner: null,
    mode,
    difficulty,
  };
}

export function flipCard(state: MemoryMatchState, id: number): { next: MemoryMatchState; outcome: 'first' | 'match' | 'mismatch' | 'ignored' } {
  if (state.locked || state.winner !== null) return { next: state, outcome: 'ignored' };
  const card = state.cards.find((c) => c.id === id);
  if (!card || card.flipped || card.matched) return { next: state, outcome: 'ignored' };

  const cards = state.cards.map((c) => (c.id === id ? { ...c, flipped: true } : c));
  const flippedIds = [...state.flippedIds, id];

  if (flippedIds.length === 1) {
    return { next: { ...state, cards, flippedIds }, outcome: 'first' };
  }

  const [aId, bId] = flippedIds;
  const a = cards.find((c) => c.id === aId)!;
  const b = cards.find((c) => c.id === bId)!;
  const moves = state.moves + 1;

  if (a.pairId === b.pairId) {
    const matchedCards = cards.map((c) => (c.id === aId || c.id === bId ? { ...c, matched: true } : c));
    const pairsFound: [number, number] = [...state.pairsFound] as [number, number];
    pairsFound[state.turn]++;
    const streak = state.streak + 1;
    const score = state.score + 50 + (streak - 1) * 20;
    const allDone = matchedCards.every((c) => c.matched);
    let winner: MemoryMatchState['winner'] = null;
    if (allDone) {
      if (state.mode === 'pass-and-play') {
        winner = pairsFound[0] > pairsFound[1] ? 0 : pairsFound[1] > pairsFound[0] ? 1 : 'draw';
      } else {
        winner = 0;
      }
    }
    return {
      next: { ...state, cards: matchedCards, flippedIds: [], pairsFound, moves, streak, score, winner },
      outcome: 'match',
    };
  }

  return {
    next: { ...state, cards, flippedIds, moves, streak: 0, locked: true },
    outcome: 'mismatch',
  };
}

export function resolveMismatch(state: MemoryMatchState): MemoryMatchState {
  const flippedSet = new Set(state.flippedIds);
  const cards = state.cards.map((c) => (flippedSet.has(c.id) ? { ...c, flipped: false } : c));
  return {
    ...state,
    cards,
    flippedIds: [],
    locked: false,
    turn: state.mode === 'pass-and-play' ? (state.turn === 0 ? 1 : 0) : 0,
  };
}

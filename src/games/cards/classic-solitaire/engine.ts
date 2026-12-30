import type { Difficulty } from '@/core/types';
import { createDeck, SUIT_COLOR, type PlayingCard, type Suit } from '../_shared/deck';

export interface TableauCard extends PlayingCard {
  faceUp: boolean;
}

export type PileSelection =
  | { source: 'waste' }
  | { source: 'tableau'; col: number; cardIndex: number }
  | { source: 'foundation'; suit: Suit };

export interface SolitaireState {
  stock: PlayingCard[];
  waste: PlayingCard[];
  foundations: Record<Suit, PlayingCard[]>;
  tableau: TableauCard[][];
  drawCount: 1 | 3;
  passesLeft: number; // -1 = unlimited
  score: number;
  moves: number;
  won: boolean;
  selection: PileSelection | null;
  history: Array<{
    stock: PlayingCard[];
    waste: PlayingCard[];
    foundations: Record<Suit, PlayingCard[]>;
    tableau: TableauCard[][];
    passesLeft: number;
    score: number;
    moves: number;
  }>;
}

export function createSolitaireState(difficulty: Difficulty): SolitaireState {
  const deck = createDeck(false);
  const tableau: TableauCard[][] = Array.from({ length: 7 }, () => []);
  let cursor = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = deck[cursor++];
      tableau[col].push({ ...card, faceUp: row === col });
    }
  }
  const stock = deck.slice(cursor);
  return {
    stock,
    waste: [],
    foundations: { S: [], H: [], D: [], C: [] },
    tableau,
    drawCount: difficulty === 'hard' ? 3 : 1,
    passesLeft: difficulty === 'easy' ? -1 : 3,
    score: 0,
    moves: 0,
    won: false,
    selection: null,
    history: [],
  };
}

function snapshotOf(s: SolitaireState) {
  return {
    stock: s.stock.map((c) => ({ ...c })),
    waste: s.waste.map((c) => ({ ...c })),
    foundations: {
      S: [...s.foundations.S],
      H: [...s.foundations.H],
      D: [...s.foundations.D],
      C: [...s.foundations.C],
    },
    tableau: s.tableau.map((col) => col.map((c) => ({ ...c }))),
    passesLeft: s.passesLeft,
    score: s.score,
    moves: s.moves,
  };
}

export function drawFromStock(state: SolitaireState): SolitaireState {
  if (state.won) return state;
  const snap = snapshotOf(state);
  if (state.stock.length === 0) {
    if (state.waste.length === 0 || state.passesLeft === 0) return state;
    return {
      ...state,
      stock: [...state.waste].reverse(),
      waste: [],
      passesLeft: state.passesLeft > 0 ? state.passesLeft - 1 : -1,
      moves: state.moves + 1,
      selection: null,
      history: [...state.history.slice(-19), snap],
    };
  }
  const take = Math.min(state.drawCount, state.stock.length);
  const stock = state.stock.slice(0, state.stock.length - take);
  const drawn = state.stock.slice(state.stock.length - take).reverse();
  return {
    ...state,
    stock,
    waste: [...state.waste, ...drawn],
    moves: state.moves + 1,
    selection: null,
    history: [...state.history.slice(-19), snap],
  };
}

export function canMoveToFoundation(card: PlayingCard, foundation: PlayingCard[]): boolean {
  if (foundation.length === 0) return card.rank === 1;
  return foundation[foundation.length - 1].suit === card.suit && card.rank === foundation[foundation.length - 1].rank + 1;
}

export function canMoveToTableau(card: PlayingCard, col: TableauCard[]): boolean {
  if (col.length === 0) return card.rank === 13;
  const top = col[col.length - 1];
  if (!top.faceUp) return false;
  return SUIT_COLOR[top.suit] !== SUIT_COLOR[card.suit] && top.rank === card.rank + 1;
}

function checkWon(foundations: Record<Suit, PlayingCard[]>): boolean {
  return (
    foundations.S.length === 13 &&
    foundations.H.length === 13 &&
    foundations.D.length === 13 &&
    foundations.C.length === 13
  );
}

function flipTopIfNeeded(col: TableauCard[]): number {
  if (col.length > 0 && !col[col.length - 1].faceUp) {
    col[col.length - 1] = { ...col[col.length - 1], faceUp: true };
    return 5;
  }
  return 0;
}

export function tryAutoMove(state: SolitaireState, sel: PileSelection): { next: SolitaireState; moved: boolean } {
  const snap = snapshotOf(state);
  const waste = [...state.waste];
  const tableau = state.tableau.map((c) => c.map((card) => ({ ...card })));
  const foundations: Record<Suit, PlayingCard[]> = {
    S: [...state.foundations.S],
    H: [...state.foundations.H],
    D: [...state.foundations.D],
    C: [...state.foundations.C],
  };

  let moving: PlayingCard[] = [];
  if (sel.source === 'waste') {
    if (waste.length === 0) return { next: state, moved: false };
    moving = [waste[waste.length - 1]];
  } else if (sel.source === 'tableau') {
    const col = tableau[sel.col];
    if (!col || !col[sel.cardIndex]?.faceUp) return { next: state, moved: false };
    moving = col.slice(sel.cardIndex);
  } else {
    return { next: state, moved: false };
  }

  let bonus = 0;
  let destinationFound = false;

  // 1. Prefer moving single card to its foundation
  if (moving.length === 1) {
    const card = moving[0];
    if (canMoveToFoundation(card, foundations[card.suit])) {
      foundations[card.suit].push({ id: card.id, suit: card.suit, rank: card.rank });
      if (sel.source === 'waste') waste.pop();
      else {
        tableau[sel.col].splice(sel.cardIndex);
        bonus += flipTopIfNeeded(tableau[sel.col]);
      }
      bonus += 15;
      destinationFound = true;
    }
  }

  // 2. Otherwise try valid tableau column (prefer non-empty first, avoid moving King from empty-base col to another empty col)
  if (!destinationFound) {
    const lead = moving[0];
    const targetCols = tableau
      .map((_, i) => i)
      .filter((i) => !(sel.source === 'tableau' && i === sel.col))
      .sort((a, b) => (tableau[b].length > 0 ? 1 : 0) - (tableau[a].length > 0 ? 1 : 0));

    for (const tc of targetCols) {
      if (sel.source === 'tableau' && sel.cardIndex === 0 && lead.rank === 13 && tableau[tc].length === 0) {
        continue;
      }
      if (canMoveToTableau(lead, tableau[tc])) {
        tableau[tc].push(...moving.map((c) => ({ ...c, faceUp: true })));
        if (sel.source === 'waste') {
          waste.pop();
          bonus += 5;
        } else {
          tableau[sel.col].splice(sel.cardIndex);
          bonus += flipTopIfNeeded(tableau[sel.col]);
        }
        destinationFound = true;
        break;
      }
    }
  }

  if (!destinationFound) return { next: state, moved: false };

  const won = checkWon(foundations);
  const score = state.score + bonus + (won ? 500 : 0);
  return {
    next: {
      ...state,
      waste,
      tableau,
      foundations,
      score,
      moves: state.moves + 1,
      won,
      selection: null,
      history: [...state.history.slice(-19), snap],
    },
    moved: true,
  };
}

export function undoSolitaire(state: SolitaireState): SolitaireState {
  if (state.history.length === 0) return state;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    ...prev,
    won: false,
    selection: null,
    history: state.history.slice(0, -1),
  };
}

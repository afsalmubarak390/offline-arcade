import type { Difficulty, PlayMode } from '@/core/types';
import { createPrng } from '@/shared/prng';

export interface Domino {
  id: string;
  a: number;
  b: number;
}

export interface PlacedDomino {
  left: number;
  right: number;
}

export interface DominoesState {
  boneyard: Domino[];
  hands: [Domino[], Domino[]];
  chain: PlacedDomino[];
  turn: 0 | 1;
  passesInRow: number;
  scores: [number, number];
  winner: 0 | 1 | 'draw' | null;
  moves: number;
  lastMessage: string;
  mode: PlayMode;
  difficulty: Difficulty;
}

function createDoubleSixSet(): Domino[] {
  const tiles: Domino[] = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      tiles.push({ id: `${a}-${b}`, a, b });
    }
  }
  return createPrng(Date.now() ^ Math.floor(Math.random() * 1e9)).shuffle(tiles);
}

export function createDominoesState(difficulty: Difficulty, mode: PlayMode): DominoesState {
  const set = createDoubleSixSet();
  const h0 = set.slice(0, 7);
  const h1 = set.slice(7, 14);
  const boneyard = set.slice(14);
  return {
    boneyard,
    hands: [h0, h1],
    chain: [],
    turn: 0,
    passesInRow: 0,
    scores: [0, 0],
    winner: null,
    moves: 0,
    lastMessage: 'Play any tile to start the domino chain!',
    mode,
    difficulty,
  };
}

export function pipSum(hand: Domino[]): number {
  return hand.reduce((sum, t) => sum + t.a + t.b, 0);
}

export function getOpenEnds(chain: PlacedDomino[]): [number, number] | null {
  if (chain.length === 0) return null;
  return [chain[0].left, chain[chain.length - 1].right];
}

export function canPlayOnEnd(tile: Domino, endVal: number): boolean {
  return tile.a === endVal || tile.b === endVal;
}

export function playDomino(state: DominoesState, tileId: string, side: 'left' | 'right'): DominoesState {
  if (state.winner !== null) return state;
  const p = state.turn;
  const tile = state.hands[p].find((t) => t.id === tileId);
  if (!tile) return state;

  const chain = [...state.chain];
  if (chain.length === 0) {
    chain.push({ left: tile.a, right: tile.b });
  } else if (side === 'left') {
    const end = chain[0].left;
    if (!canPlayOnEnd(tile, end)) return state;
    chain.unshift(tile.b === end ? { left: tile.a, right: tile.b } : { left: tile.b, right: tile.a });
  } else {
    const end = chain[chain.length - 1].right;
    if (!canPlayOnEnd(tile, end)) return state;
    chain.push(tile.a === end ? { left: tile.a, right: tile.b } : { left: tile.b, right: tile.a });
  }

  const hands: [Domino[], Domino[]] = [
    p === 0 ? state.hands[0].filter((t) => t.id !== tileId) : [...state.hands[0]],
    p === 1 ? state.hands[1].filter((t) => t.id !== tileId) : [...state.hands[1]],
  ];

  const scores: [number, number] = [...state.scores] as [number, number];
  let winner: DominoesState['winner'] = null;
  let msg = `Player ${p + 1} played [${tile.a}|${tile.b}].`;

  if (hands[p].length === 0) {
    const bonus = pipSum(hands[p === 0 ? 1 : 0]);
    scores[p] += bonus;
    winner = p;
    msg = `Player ${p + 1} went out for +${bonus} points!`;
  }

  return {
    ...state,
    hands,
    chain,
    turn: p === 0 ? 1 : 0,
    passesInRow: 0,
    scores,
    winner,
    moves: state.moves + 1,
    lastMessage: msg,
  };
}

export function drawOrPass(state: DominoesState): DominoesState {
  if (state.winner !== null) return state;
  const p = state.turn;
  if (state.boneyard.length > 0) {
    const boneyard = [...state.boneyard];
    const drawn = boneyard.pop()!;
    const hands: [Domino[], Domino[]] = [
      p === 0 ? [...state.hands[0], drawn] : [...state.hands[0]],
      p === 1 ? [...state.hands[1], drawn] : [...state.hands[1]],
    ];
    return {
      ...state,
      boneyard,
      hands,
      lastMessage: `Player ${p + 1} drew from the boneyard.`,
    };
  }

  const passesInRow = state.passesInRow + 1;
  if (passesInRow >= 2) {
    const p0 = pipSum(state.hands[0]);
    const p1 = pipSum(state.hands[1]);
    const winner: DominoesState['winner'] = p0 < p1 ? 0 : p1 < p0 ? 1 : 'draw';
    const scores: [number, number] = [...state.scores] as [number, number];
    if (winner === 0) scores[0] += p1 - p0;
    else if (winner === 1) scores[1] += p0 - p1;
    return {
      ...state,
      passesInRow,
      winner,
      scores,
      lastMessage:
        winner === 'draw' ? `Blocked draw! Both have ${p0} pips.` : `Blocked! Player ${winner + 1} wins on lowest pips (${Math.min(p0, p1)} vs ${Math.max(p0, p1)}).`,
    };
  }

  return {
    ...state,
    passesInRow,
    turn: p === 0 ? 1 : 0,
    lastMessage: `Player ${p + 1} passed.`,
  };
}

export function chooseAiDomino(state: DominoesState): { tileId: string; side: 'left' | 'right' } | null {
  const hand = state.hands[1];
  const ends = getOpenEnds(state.chain);
  const candidates: Array<{ tile: Domino; side: 'left' | 'right' }> = [];
  for (const tile of hand) {
    if (!ends) {
      candidates.push({ tile, side: 'right' });
    } else {
      if (canPlayOnEnd(tile, ends[0])) candidates.push({ tile, side: 'left' });
      if (canPlayOnEnd(tile, ends[1])) candidates.push({ tile, side: 'right' });
    }
  }
  if (candidates.length === 0) return null;
  if (state.difficulty === 'easy') {
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    return { tileId: pick.tile.id, side: pick.side };
  }
  // Shed highest pip tiles first
  candidates.sort((x, y) => y.tile.a + y.tile.b - (x.tile.a + x.tile.b));
  return { tileId: candidates[0].tile.id, side: candidates[0].side };
}

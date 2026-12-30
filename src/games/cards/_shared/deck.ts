import { createPrng } from '@/shared/prng';

export type Suit = 'S' | 'H' | 'D' | 'C';

export interface PlayingCard {
  id: string;
  suit: Suit;
  rank: number; // 1 (A) .. 13 (K), or in trick-taking 2..14 (A=14)
}

export const SUITS: readonly Suit[] = ['S', 'H', 'D', 'C'];

export const SUIT_SYMBOL: Record<Suit, string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
};

export const SUIT_COLOR: Record<Suit, 'red' | 'black'> = {
  S: 'black',
  C: 'black',
  H: 'red',
  D: 'red',
};

export function rankLabel(rank: number): string {
  if (rank === 1 || rank === 14) return 'A';
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  return String(rank);
}

export function createDeck(aceHigh = false, seed?: number): PlayingCard[] {
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  const deck: PlayingCard[] = [];
  for (const suit of SUITS) {
    for (let r = aceHigh ? 2 : 1; r <= (aceHigh ? 14 : 13); r++) {
      deck.push({ id: `${suit}${r}`, suit, rank: r });
    }
  }
  return rng.shuffle(deck);
}

export function sortHand(hand: PlayingCard[]): PlayingCard[] {
  const order: Record<Suit, number> = { S: 0, H: 1, C: 2, D: 3 };
  return [...hand].sort((a, b) => order[a.suit] - order[b.suit] || a.rank - b.rank);
}

import type { Difficulty } from '@/core/types';
import { createDeck, sortHand, type PlayingCard, type Suit } from '../_shared/deck';

export interface TrickPlay {
  seat: number; // 0=You, 1=West, 2=North (partner), 3=East
  card: PlayingCard;
}

export interface SpadesState {
  hands: PlayingCard[][]; // 4 seats
  bids: Array<number | null>; // 4 seats (0 = Nil)
  tricksWon: number[];
  trick: TrickPlay[];
  leadSeat: number;
  turnSeat: number;
  spadesBroken: boolean;
  phase: 'bidding' | 'playing' | 'round-end' | 'match-end';
  teamScores: [number, number]; // [You&North, East&West]
  teamBags: [number, number];
  targetScore: number;
  roundNumber: number;
  lastMessage: string;
  difficulty: Difficulty;
  winner: 'us' | 'them' | 'draw' | null;
}

export const SEAT_NAMES = ['You', 'West', 'North', 'East'] as const;

export function estimateBid(hand: PlayingCard[]): number {
  let bid = 0;
  for (const c of hand) {
    if (c.suit === 'S' && c.rank >= 11) bid += 1;
    else if (c.suit !== 'S' && c.rank === 14) bid += 1;
    else if (c.suit !== 'S' && c.rank === 13) bid += 0.55;
  }
  return Math.max(1, Math.min(8, Math.round(bid)));
}

export function dealSpadesRound(
  difficulty: Difficulty,
  prev?: Pick<SpadesState, 'teamScores' | 'teamBags' | 'roundNumber' | 'targetScore'>
): SpadesState {
  const deck = createDeck(true);
  const hands = [0, 1, 2, 3].map((s) => sortHand(deck.slice(s * 13, (s + 1) * 13)));
  const bids: Array<number | null> = [null, estimateBid(hands[1]), estimateBid(hands[2]), estimateBid(hands[3])];
  return {
    hands,
    bids,
    tricksWon: [0, 0, 0, 0],
    trick: [],
    leadSeat: 0,
    turnSeat: 0,
    spadesBroken: false,
    phase: 'bidding',
    teamScores: prev ? [...prev.teamScores] as [number, number] : [0, 0],
    teamBags: prev ? [...prev.teamBags] as [number, number] : [0, 0],
    targetScore: prev?.targetScore ?? (difficulty === 'easy' ? 150 : 250),
    roundNumber: (prev?.roundNumber ?? 0) + 1,
    lastMessage: 'Choose your bid (0 = Nil, 1–8 tricks).',
    difficulty,
    winner: null,
  };
}

export function getLegalSpadesCards(state: SpadesState, seat: number): PlayingCard[] {
  const hand = state.hands[seat];
  if (state.trick.length === 0) {
    if (state.spadesBroken) return hand;
    const nonSpades = hand.filter((c) => c.suit !== 'S');
    return nonSpades.length > 0 ? nonSpades : hand;
  }
  const ledSuit: Suit = state.trick[0].card.suit;
  const follow = hand.filter((c) => c.suit === ledSuit);
  return follow.length > 0 ? follow : hand;
}

export function evaluateTrickWinner(trick: TrickPlay[]): number {
  const ledSuit = trick[0].card.suit;
  let winner = trick[0];
  for (let i = 1; i < trick.length; i++) {
    const p = trick[i];
    if (p.card.suit === 'S' && winner.card.suit !== 'S') winner = p;
    else if (p.card.suit === winner.card.suit && p.card.rank > winner.card.rank) winner = p;
    else if (winner.card.suit !== 'S' && p.card.suit === ledSuit && winner.card.suit === ledSuit && p.card.rank > winner.card.rank) winner = p;
  }
  return winner.seat;
}

export function chooseAiSpadesCard(state: SpadesState, seat: number): PlayingCard {
  const legal = getLegalSpadesCards(state, seat);
  if (state.difficulty === 'easy' && Math.random() < 0.45) {
    return legal[Math.floor(Math.random() * legal.length)];
  }
  const myBid = state.bids[seat] ?? 1;
  const wantTrick = state.tricksWon[seat] < myBid;
  const sorted = [...legal].sort((a, b) => {
    const scoreA = (a.suit === 'S' ? 20 : 0) + a.rank;
    const scoreB = (b.suit === 'S' ? 20 : 0) + b.rank;
    return scoreA - scoreB;
  });
  return wantTrick ? sorted[sorted.length - 1] : sorted[0];
}

export function submitHumanBid(state: SpadesState, bid: number): SpadesState {
  const bids = [...state.bids];
  bids[0] = Math.max(0, Math.min(8, bid));
  return {
    ...state,
    bids,
    phase: 'playing',
    lastMessage: `Team bid ${(bids[0] ?? 0) + (bids[2] ?? 0)} vs ${(bids[1] ?? 0) + (bids[3] ?? 0)}.`,
  };
}

function scoreTeam(
  seats: [number, number],
  bids: Array<number | null>,
  tricks: number[],
  curScore: number,
  curBags: number
): { score: number; bags: number } {
  let score = curScore;
  let bags = curBags;
  let contractBid = 0;
  let contractTricks = 0;

  for (const s of seats) {
    const b = bids[s] ?? 0;
    const t = tricks[s];
    if (b === 0) {
      score += t === 0 ? 100 : -100;
    } else {
      contractBid += b;
      contractTricks += t;
    }
  }
  if (contractBid > 0) {
    if (contractTricks >= contractBid) {
      const over = contractTricks - contractBid;
      score += contractBid * 10 + over;
      bags += over;
      if (bags >= 10) {
        score -= 100;
        bags -= 10;
      }
    } else {
      score -= contractBid * 10;
    }
  }
  return { score, bags };
}

export function playSpadesCard(state: SpadesState, seat: number, cardId: string): SpadesState {
  const legal = getLegalSpadesCards(state, seat);
  const card = legal.find((c) => c.id === cardId);
  if (!card || state.phase !== 'playing' || state.turnSeat !== seat) return state;

  const hands = state.hands.map((h, i) => (i === seat ? h.filter((c) => c.id !== cardId) : h));
  const trick: TrickPlay[] = [...state.trick, { seat, card }];
  const spadesBroken = state.spadesBroken || card.suit === 'S';

  if (trick.length < 4) {
    return {
      ...state,
      hands,
      trick,
      spadesBroken,
      turnSeat: (seat + 1) % 4,
    };
  }

  // Trick complete
  const winSeat = evaluateTrickWinner(trick);
  const tricksWon = [...state.tricksWon];
  tricksWon[winSeat] += 1;
  const roundDone = hands.every((h) => h.length === 0);

  if (!roundDone) {
    return {
      ...state,
      hands,
      trick: [],
      tricksWon,
      spadesBroken,
      leadSeat: winSeat,
      turnSeat: winSeat,
      lastMessage: `${SEAT_NAMES[winSeat]} won the trick!`,
    };
  }

  const us = scoreTeam([0, 2], state.bids, tricksWon, state.teamScores[0], state.teamBags[0]);
  const them = scoreTeam([1, 3], state.bids, tricksWon, state.teamScores[1], state.teamBags[1]);
  const reached = us.score >= state.targetScore || them.score >= state.targetScore;
  const winner: SpadesState['winner'] = reached
    ? us.score > them.score
      ? 'us'
      : them.score > us.score
        ? 'them'
        : 'draw'
    : null;

  return {
    ...state,
    hands,
    trick: [],
    tricksWon,
    spadesBroken,
    teamScores: [us.score, them.score],
    teamBags: [us.bags, them.bags],
    phase: reached ? 'match-end' : 'round-end',
    winner,
    lastMessage: reached
      ? `Final: Us ${us.score} – Them ${them.score}`
      : `Round complete! Us ${us.score} – Them ${them.score}`,
  };
}

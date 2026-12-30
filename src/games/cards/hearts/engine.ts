import type { Difficulty } from '@/core/types';
import { createDeck, sortHand, type PlayingCard } from '../_shared/deck';

export interface HeartsPlay {
  seat: number;
  card: PlayingCard;
}

export interface HeartsState {
  hands: PlayingCard[][];
  scores: number[]; // cumulative penalty (lower is better)
  roundPenalties: number[];
  trick: HeartsPlay[];
  trickCount: number;
  heartsBroken: boolean;
  turnSeat: number;
  passDir: 'left' | 'right' | 'across' | 'keep';
  passSelection: string[];
  phase: 'passing' | 'playing' | 'round-end' | 'match-end';
  roundNumber: number;
  targetScore: number;
  lastMessage: string;
  difficulty: Difficulty;
}

export const HEARTS_NAMES = ['You', 'West', 'North', 'East'] as const;
const PASS_ORDER: ReadonlyArray<HeartsState['passDir']> = ['left', 'right', 'across', 'keep'];

function findTwoOfClubsOwner(hands: PlayingCard[][]): number {
  for (let s = 0; s < 4; s++) {
    if (hands[s].some((c) => c.suit === 'C' && c.rank === 2)) return s;
  }
  return 0;
}

export function dealHeartsRound(
  difficulty: Difficulty,
  prev?: Pick<HeartsState, 'scores' | 'roundNumber' | 'targetScore'>
): HeartsState {
  const deck = createDeck(true);
  const hands = [0, 1, 2, 3].map((s) => sortHand(deck.slice(s * 13, (s + 1) * 13)));
  const roundNumber = (prev?.roundNumber ?? 0) + 1;
  const passDir = PASS_ORDER[(roundNumber - 1) % PASS_ORDER.length];
  const lead = findTwoOfClubsOwner(hands);
  return {
    hands,
    scores: prev ? [...prev.scores] : [0, 0, 0, 0],
    roundPenalties: [0, 0, 0, 0],
    trick: [],
    trickCount: 0,
    heartsBroken: false,
    turnSeat: lead,
    passDir,
    passSelection: [],
    phase: passDir === 'keep' ? 'playing' : 'passing',
    roundNumber,
    targetScore: prev?.targetScore ?? (difficulty === 'easy' ? 50 : 100),
    lastMessage:
      passDir === 'keep'
        ? `Keep round — ${HEARTS_NAMES[lead]} leads 2♣.`
        : `Select 3 cards to pass ${passDir}.`,
    difficulty,
  };
}

function isPenaltyCard(c: PlayingCard): boolean {
  return c.suit === 'H' || (c.suit === 'S' && c.rank === 12);
}

export function getLegalHeartsCards(state: HeartsState, seat: number): PlayingCard[] {
  const hand = state.hands[seat];
  if (state.trick.length === 0) {
    if (state.trickCount === 0) {
      const twoC = hand.find((c) => c.suit === 'C' && c.rank === 2);
      if (twoC) return [twoC];
    }
    if (state.heartsBroken) return hand;
    const nonHearts = hand.filter((c) => c.suit !== 'H');
    return nonHearts.length > 0 ? nonHearts : hand;
  }

  const ledSuit = state.trick[0].card.suit;
  const follow = hand.filter((c) => c.suit === ledSuit);
  if (follow.length > 0) return follow;

  if (state.trickCount === 0) {
    const safe = hand.filter((c) => !isPenaltyCard(c));
    return safe.length > 0 ? safe : hand;
  }
  return hand;
}

export function executePass(state: HeartsState): HeartsState {
  if (state.phase !== 'passing' || state.passSelection.length !== 3) return state;
  const offset = state.passDir === 'left' ? 1 : state.passDir === 'right' ? 3 : 2;
  const passingCards: PlayingCard[][] = [[], [], [], []];
  const remaining: PlayingCard[][] = state.hands.map((hand, s) => {
    if (s === 0) {
      const picked = hand.filter((c) => state.passSelection.includes(c.id));
      passingCards[0] = picked;
      return hand.filter((c) => !state.passSelection.includes(c.id));
    }
    // AI passes highest risky cards (Q♠, high Hearts, then highest rank)
    const sorted = [...hand].sort((a, b) => {
      const w = (c: PlayingCard) =>
        (c.suit === 'S' && c.rank === 12 ? 100 : 0) + (c.suit === 'H' ? 20 : 0) + c.rank;
      return w(b) - w(a);
    });
    passingCards[s] = sorted.slice(0, 3);
    const ids = new Set(passingCards[s].map((c) => c.id));
    return hand.filter((c) => !ids.has(c.id));
  });

  const nextHands = remaining.map((hand, s) => {
    const sender = (s - offset + 4) % 4;
    return sortHand([...hand, ...passingCards[sender]]);
  });
  const lead = findTwoOfClubsOwner(nextHands);

  return {
    ...state,
    hands: nextHands,
    passSelection: [],
    phase: 'playing',
    turnSeat: lead,
    lastMessage: `Cards passed ${state.passDir}. ${HEARTS_NAMES[lead]} leads 2♣.`,
  };
}

export function chooseAiHeartsCard(state: HeartsState, seat: number): PlayingCard {
  const legal = getLegalHeartsCards(state, seat);
  if (state.difficulty === 'easy' && Math.random() < 0.4) {
    return legal[Math.floor(Math.random() * legal.length)];
  }
  // Prefer dumping Q♠ if void, else play low to avoid winning penalty tricks
  const qs = legal.find((c) => c.suit === 'S' && c.rank === 12);
  if (qs && state.trick.length > 0 && state.trick[0].card.suit !== 'S') {
    return qs;
  }
  const sorted = [...legal].sort((a, b) => a.rank - b.rank);
  return state.trick.length === 0 ? sorted[0] : sorted[0];
}

export function playHeartsCard(state: HeartsState, seat: number, cardId: string): HeartsState {
  const legal = getLegalHeartsCards(state, seat);
  const card = legal.find((c) => c.id === cardId);
  if (!card || state.phase !== 'playing' || state.turnSeat !== seat) return state;

  const hands = state.hands.map((h, i) => (i === seat ? h.filter((c) => c.id !== cardId) : h));
  const trick: HeartsPlay[] = [...state.trick, { seat, card }];
  const heartsBroken = state.heartsBroken || card.suit === 'H';

  if (trick.length < 4) {
    return { ...state, hands, trick, heartsBroken, turnSeat: (seat + 1) % 4 };
  }

  const ledSuit = trick[0].card.suit;
  let winPlay = trick[0];
  for (let i = 1; i < trick.length; i++) {
    if (trick[i].card.suit === ledSuit && trick[i].card.rank > winPlay.card.rank) {
      winPlay = trick[i];
    }
  }
  const pts = trick.reduce(
    (sum, p) => sum + (p.card.suit === 'H' ? 1 : p.card.suit === 'S' && p.card.rank === 12 ? 13 : 0),
    0
  );
  const roundPenalties = [...state.roundPenalties];
  roundPenalties[winPlay.seat] += pts;
  const trickCount = state.trickCount + 1;

  if (trickCount < 13) {
    return {
      ...state,
      hands,
      trick: [],
      trickCount,
      roundPenalties,
      heartsBroken,
      turnSeat: winPlay.seat,
      lastMessage: `${HEARTS_NAMES[winPlay.seat]} took trick${pts > 0 ? ` (+${pts} penalty)` : ''}.`,
    };
  }

  // Round scoring + Shoot the Moon
  const moonShooter = roundPenalties.findIndex((p) => p === 26);
  const scores = [...state.scores];
  if (moonShooter !== -1) {
    for (let s = 0; s < 4; s++) {
      if (s !== moonShooter) scores[s] += 26;
    }
  } else {
    for (let s = 0; s < 4; s++) scores[s] += roundPenalties[s];
  }
  const over = scores.some((s) => s >= state.targetScore);
  return {
    ...state,
    hands,
    trick: [],
    trickCount,
    roundPenalties,
    scores,
    heartsBroken,
    phase: over ? 'match-end' : 'round-end',
    lastMessage:
      moonShooter !== -1
        ? `${HEARTS_NAMES[moonShooter]} Shot the Moon! +26 to rivals.`
        : `Round complete! Scores: ${scores.join(' / ')}`,
  };
}

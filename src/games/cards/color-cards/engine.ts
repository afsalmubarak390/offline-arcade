import type { Difficulty, PlayMode } from '@/core/types';
import { createPrng } from '@/shared/prng';

export type CardColor = 'red' | 'blue' | 'green' | 'amber' | 'wild';
export type CardValue =
  | '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9'
  | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4';

export interface ColorCard {
  id: string;
  color: CardColor;
  value: CardValue;
}

export interface ColorCardsState {
  deck: ColorCard[];
  discard: ColorCard[];
  hands: ColorCard[][]; // 2 players (or 4 in vs-ai)
  playerNames: string[];
  activeColor: Exclude<CardColor, 'wild'>;
  currentPlayer: number;
  direction: 1 | -1;
  pendingWildCardId: string | null;
  calledLast: boolean[];
  lastMessage: string;
  moves: number;
  score: number;
  winner: number | null;
  privacyCurtain: boolean;
  mode: PlayMode;
  difficulty: Difficulty;
}

export const COLOR_STYLES: Record<Exclude<CardColor, 'wild'>, { bg: string; label: string; symbol: string }> = {
  red: { bg: '#EF4444', label: 'Crimson', symbol: '▲' },
  blue: { bg: '#3B82F6', label: 'Cobalt', symbol: '●' },
  green: { bg: '#22C55E', label: 'Emerald', symbol: '■' },
  amber: { bg: '#F59E0B', label: 'Amber', symbol: '◆' },
};

function buildOriginalDeck(seed?: number): ColorCard[] {
  const rng = createPrng(seed ?? Date.now() ^ Math.floor(Math.random() * 1e9));
  const colors: Array<Exclude<CardColor, 'wild'>> = ['red', 'blue', 'green', 'amber'];
  const cards: ColorCard[] = [];
  let id = 0;

  for (const color of colors) {
    cards.push({ id: `cc-${id++}`, color, value: '0' });
    for (const num of ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const) {
      cards.push({ id: `cc-${id++}`, color, value: num });
      cards.push({ id: `cc-${id++}`, color, value: num });
    }
    for (const action of ['skip', 'reverse', 'draw2'] as const) {
      cards.push({ id: `cc-${id++}`, color, value: action });
      cards.push({ id: `cc-${id++}`, color, value: action });
    }
  }
  for (let i = 0; i < 4; i++) {
    cards.push({ id: `cc-${id++}`, color: 'wild', value: 'wild' });
    cards.push({ id: `cc-${id++}`, color: 'wild', value: 'wild4' });
  }
  return rng.shuffle(cards);
}

export function createColorCardsState(difficulty: Difficulty, mode: PlayMode): ColorCardsState {
  const deck = buildOriginalDeck();
  const numPlayers = mode === 'pass-and-play' ? 2 : 3;
  const hands: ColorCard[][] = Array.from({ length: numPlayers }, () => []);
  for (let i = 0; i < 7; i++) {
    for (let p = 0; p < numPlayers; p++) {
      hands[p].push(deck.pop()!);
    }
  }
  // Ensure starter card is not wild
  let starterIdx = deck.findIndex((c) => c.color !== 'wild');
  if (starterIdx === -1) starterIdx = 0;
  const [starter] = deck.splice(starterIdx, 1);

  return {
    deck,
    discard: [starter],
    hands,
    playerNames:
      mode === 'pass-and-play' ? ['Player 1', 'Player 2'] : ['You', 'Bot Nova', 'Bot Pulse'],
    activeColor: starter.color === 'wild' ? 'blue' : starter.color,
    currentPlayer: 0,
    direction: 1,
    pendingWildCardId: null,
    calledLast: new Array<boolean>(numPlayers).fill(false),
    lastMessage: 'Match colour, number, or symbol to shed your hand first!',
    moves: 0,
    score: 0,
    winner: null,
    privacyCurtain: false,
    mode,
    difficulty,
  };
}

export function isPlayableCard(card: ColorCard, top: ColorCard, activeColor: Exclude<CardColor, 'wild'>): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  return card.value === top.value;
}

function drawCards(state: ColorCardsState, playerIdx: number, count: number): { deck: ColorCard[]; discard: ColorCard[]; hands: ColorCard[][] } {
  let deck = [...state.deck];
  let discard = [...state.discard];
  const hands = state.hands.map((h) => [...h]);
  for (let i = 0; i < count; i++) {
    if (deck.length === 0) {
      if (discard.length <= 1) break;
      const top = discard.pop()!;
      const rng = createPrng(Date.now() + i);
      deck = rng.shuffle(discard);
      discard = [top];
    }
    const card = deck.pop();
    if (card) hands[playerIdx].push(card);
  }
  return { deck, discard, hands };
}

function cardPoints(cards: ColorCard[]): number {
  return cards.reduce((sum, c) => {
    if (c.value === 'wild' || c.value === 'wild4') return sum + 50;
    if (c.value === 'skip' || c.value === 'reverse' || c.value === 'draw2') return sum + 20;
    return sum + Number(c.value);
  }, 0);
}

export function playColorCard(
  state: ColorCardsState,
  cardId: string,
  chosenColor?: Exclude<CardColor, 'wild'>
): ColorCardsState {
  if (state.winner !== null) return state;
  const p = state.currentPlayer;
  const hand = state.hands[p];
  const card = hand.find((c) => c.id === cardId);
  const top = state.discard[state.discard.length - 1];
  if (!card || !isPlayableCard(card, top, state.activeColor)) return state;

  if (card.color === 'wild' && !chosenColor) {
    return { ...state, pendingWildCardId: cardId };
  }

  let hands = state.hands.map((h, i) => (i === p ? h.filter((c) => c.id !== cardId) : [...h]));
  let deck = [...state.deck];
  let discard = [...state.discard, card];
  let activeColor: Exclude<CardColor, 'wild'> = card.color === 'wild' ? chosenColor! : card.color;
  let direction = state.direction;
  const numPlayers = hands.length;
  const calledLast = [...state.calledLast];
  let note = `${state.playerNames[p]} played ${card.color === 'wild' ? activeColor.toUpperCase() + ' ' : ''}${card.value.toUpperCase()}.`;

  // Check LAST! call penalty for human if dropping to 1 card without pressing LAST!
  if (hands[p].length === 1 && !calledLast[p] && (p === 0 || state.mode === 'pass-and-play')) {
    const res = drawCards({ ...state, deck, discard, hands }, p, 1);
    deck = res.deck;
    discard = res.discard;
    hands = res.hands;
    note += ' Forgot LAST! (+1 card)';
  } else if (hands[p].length > 1) {
    calledLast[p] = false;
  }

  if (hands[p].length === 0) {
    const oppPoints = hands.reduce((sum, h, i) => (i === p ? sum : sum + cardPoints(h)), 0);
    return {
      ...state,
      deck,
      discard,
      hands,
      activeColor,
      pendingWildCardId: null,
      winner: p,
      score: p === 0 ? state.score + oppPoints + 100 : state.score,
      moves: state.moves + 1,
      lastMessage: `${state.playerNames[p]} wins the round!`,
    };
  }

  let step = 1;
  if (card.value === 'reverse') {
    direction = direction === 1 ? -1 : 1;
    if (numPlayers === 2) step = 2;
  } else if (card.value === 'skip') {
    step = 2;
  } else if (card.value === 'draw2') {
    const victim = (p + direction + numPlayers) % numPlayers;
    const res = drawCards({ ...state, deck, discard, hands }, victim, 2);
    deck = res.deck;
    discard = res.discard;
    hands = res.hands;
    step = 2;
    note += ` ${state.playerNames[victim]} draws 2!`;
  } else if (card.value === 'wild4') {
    const victim = (p + direction + numPlayers) % numPlayers;
    const res = drawCards({ ...state, deck, discard, hands }, victim, 4);
    deck = res.deck;
    discard = res.discard;
    hands = res.hands;
    step = 2;
    note += ` ${state.playerNames[victim]} draws 4!`;
  }

  const nextPlayer = (p + direction * step + numPlayers * 4) % numPlayers;
  return {
    ...state,
    deck,
    discard,
    hands,
    activeColor,
    direction,
    currentPlayer: nextPlayer,
    pendingWildCardId: null,
    calledLast,
    moves: state.moves + 1,
    score: p === 0 ? state.score + 15 : state.score,
    lastMessage: note,
    privacyCurtain: state.mode === 'pass-and-play' && nextPlayer !== p,
  };
}

export function drawTurnCard(state: ColorCardsState): ColorCardsState {
  if (state.winner !== null) return state;
  const p = state.currentPlayer;
  const { deck, discard, hands } = drawCards(state, p, 1);
  const numPlayers = hands.length;
  const nextPlayer = (p + state.direction + numPlayers) % numPlayers;
  const calledLast = [...state.calledLast];
  calledLast[p] = false;
  return {
    ...state,
    deck,
    discard,
    hands,
    calledLast,
    currentPlayer: nextPlayer,
    moves: state.moves + 1,
    lastMessage: `${state.playerNames[p]} drew a card.`,
    privacyCurtain: state.mode === 'pass-and-play' && nextPlayer !== p,
  };
}

export function pickAiMove(state: ColorCardsState): { cardId: string | null; color?: Exclude<CardColor, 'wild'> } {
  const hand = state.hands[state.currentPlayer];
  const top = state.discard[state.discard.length - 1];
  const playable = hand.filter((c) => isPlayableCard(c, top, state.activeColor));
  if (playable.length === 0) return { cardId: null };

  const choice =
    state.difficulty === 'easy'
      ? playable[Math.floor(Math.random() * playable.length)]
      : [...playable].sort((a, b) => {
          const score = (c: ColorCard) =>
            c.value === 'wild4' ? 4 : c.value === 'draw2' ? 3 : c.value === 'skip' || c.value === 'reverse' ? 2 : 1;
          return score(b) - score(a);
        })[0];

  if (choice.color === 'wild') {
    const counts: Record<Exclude<CardColor, 'wild'>, number> = { red: 0, blue: 0, green: 0, amber: 0 };
    for (const c of hand) {
      if (c.color !== 'wild') counts[c.color]++;
    }
    const best = (Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'blue') as Exclude<CardColor, 'wild'>;
    return { cardId: choice.id, color: best };
  }
  return { cardId: choice.id };
}

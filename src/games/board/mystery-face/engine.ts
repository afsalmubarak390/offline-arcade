import type { Difficulty, PlayMode } from '@/core/types';
import { createPrng } from '@/shared/prng';

export interface Character {
  id: number;
  name: string;
  hair: 'dark' | 'gold' | 'red' | 'silver';
  glasses: boolean;
  hat: boolean;
  beard: boolean;
  smile: boolean;
  color: string;
  emoji: string;
}

export interface TraitQuestion {
  id: string;
  label: string;
  test: (c: Character) => boolean;
}

const NAMES = [
  'Ari', 'Bea', 'Cam', 'Dee', 'Eli', 'Fay',
  'Gus', 'Hana', 'Ivo', 'Joy', 'Kai', 'Leo',
  'Mia', 'Noa', 'Ollie', 'Pia', 'Quinn', 'Rey',
  'Sam', 'Tia', 'Uma', 'Vic', 'Wren', 'Zoe',
];

const HAIR_LIST: Character['hair'][] = ['dark', 'gold', 'red', 'silver'];
const BG_COLORS = ['#7657FF', '#00C8FF', '#EC4899', '#22C55E', '#F59E0B', '#F43F5E', '#14B8A6', '#6366F1'];

export const CHARACTERS: Character[] = NAMES.map((name, i) => ({
  id: i,
  name,
  hair: HAIR_LIST[i % 4],
  glasses: (i & 1) === 1,
  hat: i % 3 === 0,
  beard: i % 5 === 0,
  smile: i % 2 === 0 || i % 7 === 0,
  color: BG_COLORS[i % BG_COLORS.length],
  emoji: ['🧑‍🚀', '👩‍🎨', '🧑‍🍳', '👨‍🔬', '👩‍✈️', '🧑‍🎤', '🧙', '🕵️'][i % 8],
}));

export const QUESTIONS: TraitQuestion[] = [
  { id: 'glasses', label: 'Wears glasses?', test: (c) => c.glasses },
  { id: 'hat', label: 'Wears a hat?', test: (c) => c.hat },
  { id: 'beard', label: 'Has a beard?', test: (c) => c.beard },
  { id: 'smile', label: 'Is smiling?', test: (c) => c.smile },
  { id: 'hair-dark', label: 'Dark hair?', test: (c) => c.hair === 'dark' },
  { id: 'hair-gold', label: 'Gold hair?', test: (c) => c.hair === 'gold' },
  { id: 'hair-red', label: 'Red hair?', test: (c) => c.hair === 'red' },
  { id: 'hair-silver', label: 'Silver hair?', test: (c) => c.hair === 'silver' },
];

export interface MysteryFaceState {
  secrets: [number, number]; // [P1 secret char id, P2/AI secret char id]
  eliminated: [number[], number[]]; // ids eliminated by each player
  aiAskedIds: string[];
  turn: 0 | 1;
  winner: 0 | 1 | null;
  moves: number;
  lastAnswer: string;
  guessMode: boolean;
  mode: PlayMode;
  difficulty: Difficulty;
}

export function createMysteryFaceState(difficulty: Difficulty, mode: PlayMode): MysteryFaceState {
  const rng = createPrng(Date.now() ^ Math.floor(Math.random() * 1e9));
  return {
    secrets: [rng.nextInt(0, CHARACTERS.length - 1), rng.nextInt(0, CHARACTERS.length - 1)],
    eliminated: [[], []],
    aiAskedIds: [],
    turn: 0,
    winner: null,
    moves: 0,
    lastAnswer: 'Ask a trait question to rule out suspects, or switch to Guess mode!',
    guessMode: false,
    mode,
    difficulty,
  };
}

export function askQuestion(state: MysteryFaceState, qId: string): MysteryFaceState {
  if (state.winner !== null) return state;
  const q = QUESTIONS.find((item) => item.id === qId);
  if (!q) return state;
  const p = state.turn;
  const opp: 0 | 1 = p === 0 ? 1 : 0;
  const target = CHARACTERS[state.secrets[opp]];
  const yes = q.test(target);

  const newlyElim = CHARACTERS.filter((c) => q.test(c) !== yes).map((c) => c.id);
  const elimSet = new Set([...state.eliminated[p], ...newlyElim]);
  const eliminated: [number[], number[]] = [state.eliminated[0], state.eliminated[1]];
  eliminated[p] = [...elimSet];

  const aiAskedIds = p === 1 ? [...state.aiAskedIds, qId] : state.aiAskedIds;

  return {
    ...state,
    eliminated,
    aiAskedIds,
    turn: opp,
    moves: state.moves + 1,
    lastAnswer: `${p === 0 ? 'You' : state.mode === 'vs-ai' ? 'AI' : 'P2'} asked "${q.label}" → ${yes ? 'YES!' : 'NO!'}`,
  };
}

export function submitGuess(state: MysteryFaceState, charId: number): MysteryFaceState {
  if (state.winner !== null) return state;
  const p = state.turn;
  const opp: 0 | 1 = p === 0 ? 1 : 0;
  const correct = state.secrets[opp] === charId;
  const char = CHARACTERS[charId];
  return {
    ...state,
    winner: correct ? p : opp,
    moves: state.moves + 1,
    guessMode: false,
    lastAnswer: correct
      ? `Correct! ${p === 0 ? 'You' : 'AI'} guessed ${char.name}!`
      : `Wrong guess (${char.name})! Secret was ${CHARACTERS[state.secrets[opp]].name}.`,
  };
}

export function chooseAiQuestionOrGuess(state: MysteryFaceState): { type: 'guess'; id: number } | { type: 'ask'; qId: string } {
  const remaining = CHARACTERS.filter((c) => !state.eliminated[1].includes(c.id));
  if (remaining.length <= 2) {
    const pick = remaining[Math.floor(Math.random() * remaining.length)] ?? CHARACTERS[0];
    return { type: 'guess', id: pick.id };
  }
  const unasked = QUESTIONS.filter((q) => !state.aiAskedIds.includes(q.id));
  if (unasked.length === 0) {
    return { type: 'guess', id: remaining[0].id };
  }
  if (state.difficulty === 'easy') {
    return { type: 'ask', qId: unasked[Math.floor(Math.random() * unasked.length)].id };
  }
  // Best split closest to 50/50 (information gain!)
  const sorted = [...unasked].sort((a, b) => {
    const bal = (q: TraitQuestion) => {
      const yesCount = remaining.filter((c) => q.test(c)).length;
      return Math.abs(remaining.length / 2 - yesCount);
    };
    return bal(a) - bal(b);
  });
  return { type: 'ask', qId: sorted[0].id };
}

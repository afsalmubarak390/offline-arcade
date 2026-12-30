import { createPrng } from '@/shared/prng';

export interface WordConnectPuzzle {
  letters: string[];
  targets: string[];
  bonus: string[];
}

const LEVEL_BANKS: readonly WordConnectPuzzle[] = [
  { letters: ['C', 'A', 'T', 'S'], targets: ['CAT', 'ACT', 'SAT', 'CAST', 'CATS'], bonus: ['AT'] },
  { letters: ['S', 'T', 'A', 'R'], targets: ['STAR', 'ARTS', 'RATS', 'TAR', 'RAT', 'ART'], bonus: ['SAT'] },
  { letters: ['P', 'L', 'A', 'Y'], targets: ['PLAY', 'PAY', 'LAY', 'LAP', 'PAL'], bonus: ['YAP'] },
  { letters: ['T', 'I', 'M', 'E'], targets: ['TIME', 'ITEM', 'MITE', 'TIE', 'MET'], bonus: ['EMIT'] },
  { letters: ['H', 'E', 'A', 'R', 'T'], targets: ['HEART', 'EARTH', 'RATE', 'HEAT', 'TEAR', 'EAR', 'ART'], bonus: ['HAT', 'ERA', 'HER'] },
  { letters: ['S', 'M', 'I', 'L', 'E'], targets: ['SMILE', 'SLIME', 'MILES', 'LIME', 'MILE', 'SLIM'], bonus: ['LIE', 'ELM'] },
  { letters: ['B', 'R', 'E', 'A', 'D'], targets: ['BREAD', 'BEARD', 'READ', 'DEAR', 'BEAR', 'EAR'], bonus: ['RED', 'BAD', 'BED'] },
  { letters: ['L', 'I', 'G', 'H', 'T'], targets: ['LIGHT', 'GILT', 'HILT', 'HIT', 'LIT'], bonus: ['GIG'] },
  { letters: ['S', 'P', 'O', 'R', 'T'], targets: ['SPORT', 'PORTS', 'SPOT', 'POST', 'STOP', 'PORT', 'TOP'], bonus: ['POT', 'ROT', 'OPT'] },
  { letters: ['W', 'A', 'T', 'E', 'R'], targets: ['WATER', 'WEAR', 'RATE', 'TEAR', 'ART', 'RAW'], bonus: ['WAR', 'EAR', 'TAR', 'EAT'] },
  { letters: ['C', 'L', 'O', 'U', 'D'], targets: ['CLOUD', 'COULD', 'LOUD', 'OLD', 'COD'], bonus: ['DUO'] },
  { letters: ['G', 'R', 'A', 'P', 'E'], targets: ['GRAPE', 'PAGE', 'PEAR', 'REAP', 'GEAR', 'AGE'], bonus: ['GAP', 'APE', 'RAG', 'RAP'] },
  { letters: ['N', 'O', 'T', 'E', 'S'], targets: ['NOTES', 'STONE', 'TONES', 'NOTE', 'TONE', 'SENT', 'NET'], bonus: ['ONE', 'TEN', 'SET', 'NOT', 'SON'] },
  { letters: ['P', 'L', 'A', 'N', 'T'], targets: ['PLANT', 'PLAN', 'PANT', 'ANT', 'PAN', 'TAN'], bonus: ['LAP', 'NAP', 'TAP', 'PAT'] },
  { letters: ['T', 'R', 'A', 'I', 'N'], targets: ['TRAIN', 'RAIN', 'RANT', 'ANTI', 'AIR', 'ART'], bonus: ['RAN', 'TAN', 'TIN'] },
];

export interface WordConnectState {
  level: number;
  letters: string[];
  targets: string[];
  bonusPool: string[];
  foundTargets: string[];
  foundBonus: string[];
  revealedHints: string[]; // "word:idx"
  selectedIndices: number[];
  score: number;
  moves: number;
  won: boolean;
  message: string;
}

export function createWordConnectState(level: number): WordConnectState {
  const bank = LEVEL_BANKS[(level - 1) % LEVEL_BANKS.length];
  const rng = createPrng(`word-connect-${level}`);
  return {
    level,
    letters: rng.shuffle(bank.letters),
    targets: [...bank.targets],
    bonusPool: [...bank.bonus],
    foundTargets: [],
    foundBonus: [],
    revealedHints: [],
    selectedIndices: [],
    score: 0,
    moves: 0,
    won: false,
    message: 'Tap or select letters around the wheel, then hit Submit!',
  };
}

export function currentWord(state: WordConnectState): string {
  return state.selectedIndices.map((i) => state.letters[i]).join('');
}

export function submitConnectedWord(state: WordConnectState): { next: WordConnectState; outcome: 'target' | 'bonus' | 'repeat' | 'invalid' } {
  const word = currentWord(state);
  if (word.length < 2) {
    return { next: { ...state, selectedIndices: [], message: 'Connect at least 2 letters.' }, outcome: 'invalid' };
  }
  if (state.foundTargets.includes(word) || state.foundBonus.includes(word)) {
    return { next: { ...state, selectedIndices: [], message: `Already found "${word}".` }, outcome: 'repeat' };
  }
  if (state.targets.includes(word)) {
    const foundTargets = [...state.foundTargets, word];
    const won = foundTargets.length === state.targets.length;
    return {
      next: {
        ...state,
        foundTargets,
        selectedIndices: [],
        score: state.score + word.length * 25 + (won ? 150 + state.level * 20 : 0),
        moves: state.moves + 1,
        won,
        message: won ? `All words solved on Level ${state.level}!` : `Found "${word}"!`,
      },
      outcome: 'target',
    };
  }
  if (state.bonusPool.includes(word)) {
    return {
      next: {
        ...state,
        foundBonus: [...state.foundBonus, word],
        selectedIndices: [],
        score: state.score + 40,
        moves: state.moves + 1,
        message: `Bonus word "${word}" (+40)!`,
      },
      outcome: 'bonus',
    };
  }
  return {
    next: {
      ...state,
      selectedIndices: [],
      moves: state.moves + 1,
      message: `"${word}" is not in this puzzle.`,
    },
    outcome: 'invalid',
  };
}

export function revealWordHint(state: WordConnectState): WordConnectState {
  for (const w of state.targets) {
    if (state.foundTargets.includes(w)) continue;
    for (let i = 0; i < w.length; i++) {
      const key = `${w}:${i}`;
      if (!state.revealedHints.includes(key)) {
        return {
          ...state,
          revealedHints: [...state.revealedHints, key],
          message: `Hint revealed in a ${w.length}-letter word!`,
        };
      }
    }
  }
  return state;
}

export function shuffleWheel(state: WordConnectState): WordConnectState {
  const rng = createPrng(Date.now());
  return { ...state, letters: rng.shuffle(state.letters), selectedIndices: [] };
}

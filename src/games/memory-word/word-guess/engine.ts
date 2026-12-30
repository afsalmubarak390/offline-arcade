import type { Difficulty } from '@/core/types';
import { dailySeed, pickWithRng, createPrng } from '@/shared/prng';

export type LetterMark = 'correct' | 'present' | 'absent';

export const WORDS_5: readonly string[] = [
  'ABOUT', 'ABOVE', 'ACTOR', 'ACUTE', 'ADAPT', 'ADMIT', 'ADOPT', 'AFTER', 'AGAIN', 'AGENT',
  'AGREE', 'AHEAD', 'ALARM', 'ALBUM', 'ALERT', 'ALIEN', 'ALIGN', 'ALIVE', 'ALLOW', 'ALONE',
  'ALONG', 'ALTER', 'AMBER', 'AMONG', 'ANGEL', 'ANGER', 'ANGLE', 'ANGRY', 'APPLE', 'APPLY',
  'ARENA', 'ARGUE', 'ARISE', 'ARMOR', 'ARROW', 'ASSET', 'AUDIO', 'AVOID', 'AWAKE', 'AWARD',
  'BADGE', 'BASIC', 'BEACH', 'BEGIN', 'BEING', 'BENCH', 'BERRY', 'BIRTH', 'BLACK', 'BLADE',
  'BLAME', 'BLANK', 'BLAST', 'BLEND', 'BLINK', 'BLOCK', 'BLOOM', 'BOARD', 'BOOST', 'BRAIN',
  'BRAND', 'BRAVE', 'BREAD', 'BREAK', 'BRICK', 'BRIEF', 'BRING', 'BROAD', 'BROWN', 'BRUSH',
  'BUILD', 'BUNCH', 'BURST', 'CABIN', 'CABLE', 'CANDY', 'CARGO', 'CARRY', 'CATCH', 'CAUSE',
  'CHAIN', 'CHAIR', 'CHALK', 'CHARM', 'CHART', 'CHASE', 'CHEAP', 'CHECK', 'CHESS', 'CHIEF',
  'CHILD', 'CHILL', 'CHORD', 'CLASS', 'CLEAN', 'CLEAR', 'CLIMB', 'CLOCK', 'CLOSE', 'CLOUD',
  'COACH', 'COAST', 'COLOR', 'COMET', 'CORAL', 'COUCH', 'COUNT', 'COURT', 'COVER', 'CRAFT',
  'CRANE', 'CRASH', 'CRAZY', 'CREAM', 'CRISP', 'CROSS', 'CROWD', 'CROWN', 'CURVE', 'CYCLE',
  'DANCE', 'DEPTH', 'DIARY', 'DIGIT', 'DOUBT', 'DRAFT', 'DRAIN', 'DRAMA', 'DREAM', 'DRESS',
  'DRIFT', 'DRINK', 'DRIVE', 'EAGER', 'EARLY', 'EARTH', 'EIGHT', 'EMPTY', 'ENJOY', 'ENTER',
  'EQUAL', 'ERROR', 'EVENT', 'EXACT', 'EXTRA', 'FABLE', 'FAITH', 'FALSE', 'FANCY', 'FEAST',
  'FIBER', 'FIELD', 'FINAL', 'FIRST', 'FLAME', 'FLASH', 'FLEET', 'FLOAT', 'FLOOR', 'FLORA',
  'FLOUR', 'FLUID', 'FOCUS', 'FORCE', 'FORGE', 'FOUND', 'FRAME', 'FRESH', 'FRONT', 'FROST',
  'FRUIT', 'FUNNY', 'GHOST', 'GIANT', 'GIVEN', 'GLASS', 'GLIDE', 'GLOBE', 'GLORY', 'GLOVE',
  'GRACE', 'GRADE', 'GRAIN', 'GRAND', 'GRANT', 'GRAPE', 'GRAPH', 'GRASP', 'GRASS', 'GREAT',
  'GREEN', 'GROUP', 'GUARD', 'GUESS', 'GUEST', 'GUIDE', 'HABIT', 'HAPPY', 'HEART', 'HEAVY',
  'HONEY', 'HORSE', 'HOTEL', 'HOUSE', 'HUMAN', 'HUMOR', 'IDEAL', 'IMAGE', 'INDEX', 'INNER',
  'INPUT', 'IVORY', 'JELLY', 'JOINT', 'JUDGE', 'JUICE', 'JUMBO', 'KNIFE', 'KNOCK', 'KNOWN',
  'LABEL', 'LARGE', 'LASER', 'LAUGH', 'LAYER', 'LEARN', 'LEMON', 'LEVEL', 'LIGHT', 'LIMIT',
  'LOCAL', 'LOGIC', 'LUCKY', 'LUNCH', 'MAGIC', 'MAJOR', 'MAKER', 'MAPLE', 'MARCH', 'MATCH',
  'MAYBE', 'MEDAL', 'METAL', 'MIGHT', 'MINOR', 'MODEL', 'MONEY', 'MONTH', 'MOTOR', 'MOUNT',
  'MOUSE', 'MOUTH', 'MOVIE', 'MUSIC', 'NAVEL', 'NERVE', 'NEVER', 'NIGHT', 'NOBLE', 'NOISE',
  'NORTH', 'NOTED', 'NOVEL', 'NURSE', 'OCEAN', 'OFFER', 'OLIVE', 'ONION', 'ORBIT', 'ORDER',
  'OTHER', 'OUTER', 'OWNER', 'PAINT', 'PANEL', 'PAPER', 'PARTY', 'PAUSE', 'PEACE', 'PEACH',
  'PEARL', 'PHASE', 'PHONE', 'PHOTO', 'PIANO', 'PIECE', 'PILOT', 'PITCH', 'PIZZA', 'PLACE',
  'PLAIN', 'PLANE', 'PLANT', 'PLATE', 'POINT', 'POWER', 'PRESS', 'PRICE', 'PRIDE', 'PRIME',
  'PRINT', 'PRIZE', 'PROOF', 'PROUD', 'PULSE', 'PUNCH', 'QUEST', 'QUICK', 'QUIET', 'QUILT',
  'RADIO', 'RAISE', 'RANGE', 'RAPID', 'RATIO', 'REACH', 'READY', 'REALM', 'RELAY', 'RIDER',
  'RIDGE', 'RIGHT', 'RIVER', 'ROAST', 'ROBOT', 'ROCKY', 'ROUND', 'ROUTE', 'ROYAL', 'RUGBY',
  'SALAD', 'SANDY', 'SCALE', 'SCARF', 'SCENE', 'SCORE', 'SCOUT', 'SENSE', 'SERVE', 'SEVEN',
  'SHADE', 'SHAKE', 'SHAPE', 'SHARE', 'SHARK', 'SHARP', 'SHEET', 'SHELF', 'SHELL', 'SHIFT',
  'SHINE', 'SHIRT', 'SHOCK', 'SHORT', 'SHOUT', 'SIGHT', 'SKILL', 'SLEEP', 'SLICE', 'SLIDE',
  'SMART', 'SMILE', 'SMOKE', 'SNAKE', 'SOLAR', 'SOLID', 'SOLVE', 'SOUND', 'SOUTH', 'SPACE',
  'SPADE', 'SPARE', 'SPARK', 'SPEAK', 'SPEED', 'SPELL', 'SPICE', 'SPINE', 'SPLIT', 'SPORT',
  'SPRAY', 'STACK', 'STAFF', 'STAGE', 'STAMP', 'STAND', 'START', 'STATE', 'STEAM', 'STEEL',
  'STICK', 'STILL', 'STONE', 'STORE', 'STORM', 'STORY', 'STRAP', 'STUDY', 'STYLE', 'SUGAR',
  'SUNNY', 'SUPER', 'SWEET', 'SWING', 'TABLE', 'TASTE', 'TEACH', 'TEMPO', 'THANK', 'THEME',
  'THICK', 'THING', 'THINK', 'THIRD', 'THREE', 'THROW', 'TIGER', 'TIMER', 'TITLE', 'TOAST',
  'TODAY', 'TOKEN', 'TOPIC', 'TOTAL', 'TOUCH', 'TOUGH', 'TOWER', 'TRACE', 'TRACK', 'TRADE',
  'TRAIL', 'TRAIN', 'TREND', 'TRIAL', 'TRIBE', 'TRICK', 'TROOP', 'TRUCK', 'TRUST', 'TRUTH',
  'TWICE', 'TWIST', 'ULTRA', 'UNCLE', 'UNDER', 'UNION', 'UNITY', 'UPPER', 'UPSET', 'URBAN',
  'USAGE', 'VALID', 'VALUE', 'VAULT', 'VENUE', 'VIDEO', 'VIRUS', 'VISIT', 'VITAL', 'VOICE',
  'WATCH', 'WATER', 'WHEEL', 'WHITE', 'WHOLE', 'WORLD', 'WORRY', 'WORTH', 'WRITE', 'YOUTH',
  'ZEBRA',
] as const;

export interface GuessRow {
  word: string;
  marks: LetterMark[];
}

export interface WordGuessState {
  target: string;
  guesses: GuessRow[];
  current: string;
  maxGuesses: number;
  status: 'playing' | 'won' | 'lost';
  daily: boolean;
  message: string;
  score: number;
  difficulty: Difficulty;
}

export function evaluateGuess(guess: string, target: string): LetterMark[] {
  const result: LetterMark[] = ['absent', 'absent', 'absent', 'absent', 'absent'];
  const remaining: Record<string, number> = {};
  for (let i = 0; i < 5; i++) {
    if (guess[i] === target[i]) result[i] = 'correct';
    else remaining[target[i]] = (remaining[target[i]] ?? 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    const ch = guess[i];
    if ((remaining[ch] ?? 0) > 0) {
      result[i] = 'present';
      remaining[ch]--;
    }
  }
  return result;
}

export function createWordGuessState(difficulty: Difficulty, daily = false): WordGuessState {
  const rng = createPrng(daily ? dailySeed('word-guess') : Date.now() ^ Math.floor(Math.random() * 1e9));
  const target = pickWithRng(WORDS_5, rng.next);
  return {
    target,
    guesses: [],
    current: '',
    maxGuesses: difficulty === 'easy' ? 7 : difficulty === 'hard' ? 5 : 6,
    status: 'playing',
    daily,
    message: daily ? 'Daily 5-letter word!' : 'Guess the secret 5-letter word.',
    score: 0,
    difficulty,
  };
}

const EXTRA_VALID_WORDS: readonly string[] = [
  'ADIEU', 'AROSE', 'CRATE', 'IRATE', 'ROATE', 'SALET', 'SLATE', 'SOARE', 'STARE', 'STONE',
  'AUREI', 'OURIE', 'AUDIO', 'OUIJA', 'SERAI', 'RAISE', 'TARES', 'LATER', 'TEARS', 'RATES',
  'ALTER', 'ALERT', 'HEART', 'EARTH', 'PEARL', 'CREAM', 'DREAM', 'CLEAN', 'BREAD', 'SMILE',
  'LIGHT', 'NIGHT', 'FIGHT', 'MIGHT', 'SIGHT', 'RIGHT', 'TIGHT', 'WORLD', 'WORDS', 'GAMES',
  'PLAYS', 'SCORE', 'BONUS', 'TILES', 'MOVES', 'LEVEL', 'RESET', 'START', 'HOUSE', 'MOUSE',
];

export const VALID_GUESS_SET: ReadonlySet<string> = new Set([...WORDS_5, ...EXTRA_VALID_WORDS]);

export function submitGuess(state: WordGuessState): { next: WordGuessState; submitted: boolean } {
  if (state.status !== 'playing') return { next: state, submitted: false };
  if (state.current.length !== 5) {
    return { next: { ...state, message: 'Enter 5 letters first.' }, submitted: false };
  }
  const guess = state.current.toUpperCase();
  if (!VALID_GUESS_SET.has(guess)) {
    return { next: { ...state, message: `"${guess}" is not in the word list.` }, submitted: false };
  }
  const marks = evaluateGuess(guess, state.target);
  const guesses = [...state.guesses, { word: guess, marks }];
  const won = guess === state.target;
  const lost = !won && guesses.length >= state.maxGuesses;
  const score = won ? (state.maxGuesses - guesses.length + 1) * 100 : 0;

  return {
    next: {
      ...state,
      guesses,
      current: '',
      status: won ? 'won' : lost ? 'lost' : 'playing',
      score,
      message: won ? `Brilliant! "${state.target}" in ${guesses.length} tries!` : lost ? `Word was "${state.target}".` : 'Keep guessing!',
    },
    submitted: true,
  };
}

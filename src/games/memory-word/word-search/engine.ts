import type { Difficulty } from '@/core/types';
import { createPrng } from '@/shared/prng';

export interface WordPlacement {
  word: string;
  cells: Array<{ r: number; c: number }>;
  found: boolean;
  color: string;
}

export interface WordSearchState {
  theme: string;
  size: number;
  grid: string[][];
  words: WordPlacement[];
  selectionStart: { r: number; c: number } | null;
  level: number;
  score: number;
  won: boolean;
  difficulty: Difficulty;
}

const THEMES: ReadonlyArray<{ name: string; words: string[] }> = [
  { name: 'Space', words: ['ORBIT', 'COMET', 'PLANET', 'STAR', 'NOVA', 'MOON', 'MARS', 'SUN'] },
  { name: 'Ocean', words: ['WHALE', 'CORAL', 'SHARK', 'TIDE', 'WAVE', 'KELP', 'SHIP', 'FISH'] },
  { name: 'Jungle', words: ['TIGER', 'PANDA', 'LEMUR', 'VINE', 'FERN', 'BEAR', 'FROG', 'LEAF'] },
  { name: 'Sports', words: ['GOAL', 'CHESS', 'GOLF', 'SWIM', 'RACE', 'JUMP', 'BALL', 'DART'] },
  { name: 'Food', words: ['PIZZA', 'MANGO', 'PASTA', 'BREAD', 'SOUP', 'CAKE', 'PEAR', 'LIME'] },
  { name: 'Music', words: ['PIANO', 'FLUTE', 'DRUM', 'CHORD', 'SONG', 'BEAT', 'TUNE', 'HARP'] },
  { name: 'Tech', words: ['CODE', 'PIXEL', 'CACHE', 'ROBOT', 'DATA', 'CHIP', 'LINK', 'BYTE'] },
  { name: 'Weather', words: ['STORM', 'CLOUD', 'FROST', 'RAIN', 'WIND', 'SNOW', 'HEAT', 'MIST'] },
  { name: 'Colors', words: ['AMBER', 'CORAL', 'GREEN', 'CYAN', 'GOLD', 'PINK', 'BLUE', 'PLUM'] },
  { name: 'Travel', words: ['TRAIN', 'PLANE', 'HOTEL', 'MAP', 'TRIP', 'PORT', 'ROAD', 'CITY'] },
  { name: 'Nature', words: ['RIVER', 'STONE', 'GRASS', 'TREE', 'HILL', 'LAKE', 'SAND', 'PINE'] },
  { name: 'Games', words: ['CARDS', 'SNAKE', 'POOL', 'LUDO', 'DICE', 'PAWN', 'GRID', 'PLAY'] },
];

const WORD_COLORS = ['#00C8FF', '#22C55E', '#F59E0B', '#EC4899', '#A855F7', '#F43F5E', '#38BDF8', '#14B8A6'];
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function createWordSearchState(level: number, difficulty: Difficulty): WordSearchState {
  const size = difficulty === 'hard' ? 10 : difficulty === 'medium' ? 9 : 8;
  const targetCount = difficulty === 'hard' ? 7 : difficulty === 'medium' ? 6 : 5;
  const theme = THEMES[(level - 1) % THEMES.length];
  const rng = createPrng(`word-search-${difficulty}-${level}`);

  const grid: string[][] = Array.from({ length: size }, () => new Array<string>(size).fill(''));
  const dirs: Array<[number, number]> =
    difficulty === 'easy'
      ? [[0, 1], [1, 0]]
      : difficulty === 'medium'
        ? [[0, 1], [1, 0], [1, 1], [1, -1]]
        : [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];

  const words: WordPlacement[] = [];
  const candidates = rng.shuffle(theme.words).filter((w) => w.length <= size);

  for (const raw of candidates) {
    if (words.length >= targetCount) break;
    const word = raw.toUpperCase();
    let placed = false;
    for (let attempt = 0; attempt < 80 && !placed; attempt++) {
      const [dr, dc] = rng.pick(dirs);
      const r0 = rng.nextInt(0, size - 1);
      const c0 = rng.nextInt(0, size - 1);
      const cells: Array<{ r: number; c: number }> = [];
      let ok = true;
      for (let i = 0; i < word.length; i++) {
        const r = r0 + dr * i;
        const c = c0 + dc * i;
        if (r < 0 || r >= size || c < 0 || c >= size) { ok = false; break; }
        if (grid[r][c] !== '' && grid[r][c] !== word[i]) { ok = false; break; }
        cells.push({ r, c });
      }
      if (ok) {
        cells.forEach(({ r, c }, i) => { grid[r][c] = word[i]; });
        words.push({ word, cells, found: false, color: WORD_COLORS[words.length % WORD_COLORS.length] });
        placed = true;
      }
    }
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === '') grid[r][c] = LETTERS[rng.nextInt(0, LETTERS.length - 1)];
    }
  }

  return {
    theme: theme.name,
    size,
    grid,
    words,
    selectionStart: null,
    level,
    score: 0,
    won: false,
    difficulty,
  };
}

export function checkLineSelection(
  state: WordSearchState,
  start: { r: number; c: number },
  end: { r: number; c: number }
): { next: WordSearchState; foundWord: string | null } {
  const dr = end.r - start.r;
  const dc = end.c - start.c;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  if (steps === 0) return { next: { ...state, selectionStart: null }, foundWord: null };
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) {
    return { next: { ...state, selectionStart: null }, foundWord: null };
  }

  const stepR = Math.sign(dr);
  const stepC = Math.sign(dc);
  let text = '';
  for (let i = 0; i <= steps; i++) {
    text += state.grid[start.r + stepR * i][start.c + stepC * i];
  }
  const rev = text.split('').reverse().join('');
  const matchIdx = state.words.findIndex((w) => !w.found && (w.word === text || w.word === rev));
  if (matchIdx === -1) {
    return { next: { ...state, selectionStart: null }, foundWord: null };
  }

  const words = state.words.map((w, i) => (i === matchIdx ? { ...w, found: true } : w));
  const won = words.every((w) => w.found);
  const foundWord = words[matchIdx].word;
  return {
    next: {
      ...state,
      words,
      selectionStart: null,
      won,
      score: state.score + foundWord.length * 25 + (won ? 200 + state.level * 20 : 0),
    },
    foundWord,
  };
}

import type { ComponentType } from 'react';
import type { GameIconProps } from '@/core/types';

// A. Puzzle & Brain Games (12)
import Icon2048 from './2048';
import IconSudoku from './sudoku';
import IconWaterSort from './water-sort';
import IconCrossSums from './cross-sums';
import IconMinesweeper from './minesweeper';
import IconBlockBurst from './block-burst';
import IconWoodenBlocks from './wooden-blocks';
import IconColorLines from './color-lines';
import IconNutsAndBolts from './nuts-and-bolts';
import IconPetdoku from './petdoku';
import IconPointers from './pointers';
import IconNumberMatch from './number-match';

// B. Card Games (4)
import IconClassicSolitaire from './classic-solitaire';
import IconSpades from './spades';
import IconHearts from './hearts';
import IconColorCards from './color-cards';

// C. Board & Strategy Games (11)
import IconChess from './chess';
import IconCheckers from './checkers';
import IconBackgammon from './backgammon';
import IconLudo from './ludo';
import IconMancala from './mancala';
import IconTicTacToe from './tic-tac-toe';
import IconConnectFour from './connect-four';
import IconDotsAndBoxes from './dots-and-boxes';
import IconShipBattle from './ship-battle';
import IconMysteryFace from './mystery-face';
import IconDominoes from './dominoes';

// D. Arcade & Casual Games (9)
import IconSnake from './snake';
import IconFruitMerge from './fruit-merge';
import IconNumberMerge from './number-merge';
import IconSandFall from './sand-fall';
import IconHoopFlyer from './hoop-flyer';
import IconSoccerPool from './soccer-pool';
import IconPool from './pool';
import IconDarts from './darts';
import IconArchery from './archery';

// E. Memory & Word Games (5)
import IconMemoryMatch from './memory-match';
import IconSoundMemory from './sound-memory';
import IconWordGuess from './word-guess';
import IconWordConnect from './word-connect';
import IconWordSearch from './word-search';

export const GAME_ICONS: Readonly<Record<string, ComponentType<GameIconProps>>> = {
  // Puzzle (12)
  '2048': Icon2048,
  sudoku: IconSudoku,
  'water-sort': IconWaterSort,
  'cross-sums': IconCrossSums,
  minesweeper: IconMinesweeper,
  'block-burst': IconBlockBurst,
  'wooden-blocks': IconWoodenBlocks,
  'color-lines': IconColorLines,
  'nuts-and-bolts': IconNutsAndBolts,
  petdoku: IconPetdoku,
  pointers: IconPointers,
  'number-match': IconNumberMatch,
  // Card (4)
  'classic-solitaire': IconClassicSolitaire,
  spades: IconSpades,
  hearts: IconHearts,
  'color-cards': IconColorCards,
  // Board (11)
  chess: IconChess,
  checkers: IconCheckers,
  backgammon: IconBackgammon,
  ludo: IconLudo,
  mancala: IconMancala,
  'tic-tac-toe': IconTicTacToe,
  'connect-four': IconConnectFour,
  'dots-and-boxes': IconDotsAndBoxes,
  'ship-battle': IconShipBattle,
  'mystery-face': IconMysteryFace,
  dominoes: IconDominoes,
  // Arcade (9)
  snake: IconSnake,
  'fruit-merge': IconFruitMerge,
  'number-merge': IconNumberMerge,
  'sand-fall': IconSandFall,
  'hoop-flyer': IconHoopFlyer,
  'soccer-pool': IconSoccerPool,
  pool: IconPool,
  darts: IconDarts,
  archery: IconArchery,
  // Memory & Word (5)
  'memory-match': IconMemoryMatch,
  'sound-memory': IconSoundMemory,
  'word-guess': IconWordGuess,
  'word-connect': IconWordConnect,
  'word-search': IconWordSearch,
};

function FallbackGameIcon({ className, size }: GameIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      width={size ?? '100%'}
      height={size ?? '100%'}
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="oa-fallback-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7657FF" />
          <stop offset="100%" stopColor="#00C8FF" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="26" fill="url(#oa-fallback-bg)" />
      <rect x="24" y="34" width="72" height="52" rx="18" fill="rgba(16,17,20,0.45)" />
      <rect x="38" y="55" width="22" height="10" rx="5" fill="#FFFFFF" />
      <rect x="44" y="49" width="10" height="22" rx="5" fill="#FFFFFF" />
      <circle cx="76" cy="54" r="5" fill="#22C55E" />
      <circle cx="84" cy="64" r="5" fill="#F59E0B" />
    </svg>
  );
}

export interface GameIconComponentProps extends GameIconProps {
  slug: string;
}

export function GameIcon({ slug, className, size }: GameIconComponentProps) {
  const Icon = GAME_ICONS[slug] ?? FallbackGameIcon;
  return <Icon className={className} size={size} />;
}

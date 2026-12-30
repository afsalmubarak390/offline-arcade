import type { Difficulty } from '../../core/types';

export interface DifficultyProfile {
  searchDepth: number;
  mistakeChance: number;
  thinkDelayMs: number;
  timeBudgetMs: number;
}

export const DEFAULT_DIFFICULTY_PROFILES: Readonly<Record<Difficulty, DifficultyProfile>> = {
  easy: {
    searchDepth: 1,
    mistakeChance: 0.45,
    thinkDelayMs: 360,
    timeBudgetMs: 80,
  },
  medium: {
    searchDepth: 3,
    mistakeChance: 0.16,
    thinkDelayMs: 420,
    timeBudgetMs: 220,
  },
  hard: {
    searchDepth: 5,
    mistakeChance: 0,
    thinkDelayMs: 480,
    timeBudgetMs: 550,
  },
} as const;

export function getDifficultyProfile(
  difficulty: Difficulty,
  overrides?: Partial<DifficultyProfile>
): DifficultyProfile {
  return {
    ...DEFAULT_DIFFICULTY_PROFILES[difficulty],
    ...overrides,
  };
}

export function shouldMakeMistake(difficulty: Difficulty, rng: () => number = Math.random): boolean {
  const chance = DEFAULT_DIFFICULTY_PROFILES[difficulty].mistakeChance;
  return rng() < chance;
}

/**
 * Picks either the optimal move or a slightly suboptimal candidate depending on difficulty.
 */
export function selectRankedMove<TMove>(
  rankedMoves: readonly TMove[],
  difficulty: Difficulty,
  rng: () => number = Math.random
): TMove | null {
  if (rankedMoves.length === 0) return null;
  if (rankedMoves.length === 1 || difficulty === 'hard') return rankedMoves[0];

  const profile = DEFAULT_DIFFICULTY_PROFILES[difficulty];
  if (rng() >= profile.mistakeChance) {
    return rankedMoves[0];
  }

  const maxIndex =
    difficulty === 'easy'
      ? Math.min(rankedMoves.length - 1, Math.max(1, Math.floor(rankedMoves.length * 0.75)))
      : Math.min(rankedMoves.length - 1, 2);
  const idx = Math.floor(rng() * (maxIndex + 1));
  return rankedMoves[idx];
}

export function mapDifficultyValue<T>(
  difficulty: Difficulty,
  values: { easy: T; medium: T; hard: T }
): T {
  return values[difficulty];
}

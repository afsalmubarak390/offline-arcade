import type { Difficulty, PlayMode } from '@/core/types';

// Simplified authentic 4-player Ludo track:
// Each token progresses steps: -1 (base), 0..50 (main 52-square ring), 51..55 (home column), 56 (finished!)
export const LUDO_COLORS = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6'] as const;
export const LUDO_NAMES = ['Red', 'Yellow', 'Green', 'Blue'] as const;
const START_OFFSET = [0, 13, 26, 39] as const;
const SAFE_RING = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
export const FINISH_STEP = 56;

export interface LudoState {
  playerCount: number;
  isAi: boolean[];
  tokens: number[][]; // playerIdx -> 4 token steps (-1..56)
  turn: number;
  dice: number | null;
  sixStreak: number;
  winner: number | null;
  moves: number;
  lastMessage: string;
  mode: PlayMode;
  difficulty: Difficulty;
}

export function createLudoState(difficulty: Difficulty, mode: PlayMode): LudoState {
  const playerCount = 4;
  const isAi = mode === 'pass-and-play' ? [false, false, false, false] : [false, true, true, true];
  return {
    playerCount,
    isAi,
    tokens: Array.from({ length: playerCount }, () => [-1, -1, -1, -1]),
    turn: 0,
    dice: null,
    sixStreak: 0,
    winner: null,
    moves: 0,
    lastMessage: 'Red rolls first! Roll a 6 to launch a token from base.',
    mode,
    difficulty,
  };
}

export function globalRingIndex(player: number, step: number): number {
  return (START_OFFSET[player] + step) % 52;
}

export function getMovableTokens(state: LudoState): number[] {
  if (state.dice === null || state.winner !== null) return [];
  const d = state.dice;
  const out: number[] = [];
  state.tokens[state.turn].forEach((step, idx) => {
    if (step === -1 && d === 6) out.push(idx);
    else if (step >= 0 && step + d <= FINISH_STEP) out.push(idx);
  });
  return out;
}

export function rollLudoDice(state: LudoState): LudoState {
  if (state.winner !== null || state.dice !== null) return state;
  const d = 1 + Math.floor(Math.random() * 6);
  const sixStreak = d === 6 ? state.sixStreak + 1 : 0;

  if (sixStreak >= 3) {
    return {
      ...state,
      dice: null,
      sixStreak: 0,
      turn: (state.turn + 1) % state.playerCount,
      lastMessage: `${LUDO_NAMES[state.turn]} rolled three 6s — turn forfeited!`,
    };
  }

  const rolled: LudoState = {
    ...state,
    dice: d,
    sixStreak,
    lastMessage: `${LUDO_NAMES[state.turn]} rolled a ${d}!`,
  };
  if (getMovableTokens(rolled).length === 0) {
    return {
      ...rolled,
      dice: null,
      sixStreak: 0,
      turn: (state.turn + 1) % state.playerCount,
      lastMessage: `${LUDO_NAMES[state.turn]} rolled ${d} — no legal moves.`,
    };
  }
  return rolled;
}

export function moveLudoToken(state: LudoState, tokenIdx: number): LudoState {
  if (state.winner !== null || state.dice === null) return state;
  const movable = getMovableTokens(state);
  if (!movable.includes(tokenIdx)) return state;

  const p = state.turn;
  const d = state.dice;
  const tokens = state.tokens.map((arr) => [...arr]);
  const cur = tokens[p][tokenIdx];
  const nextStep = cur === -1 ? 0 : cur + d;
  tokens[p][tokenIdx] = nextStep;

  let captured = false;
  if (nextStep >= 0 && nextStep <= 50) {
    const gIdx = globalRingIndex(p, nextStep);
    if (!SAFE_RING.has(gIdx)) {
      for (let op = 0; op < state.playerCount; op++) {
        if (op === p) continue;
        tokens[op] = tokens[op].map((ostep) => {
          if (ostep >= 0 && ostep <= 50 && globalRingIndex(op, ostep) === gIdx) {
            captured = true;
            return -1;
          }
          return ostep;
        });
      }
    }
  }

  const finishedAll = tokens[p].every((s) => s === FINISH_STEP);
  const bonusRoll = (d === 6 || captured || nextStep === FINISH_STEP) && !finishedAll;

  return {
    ...state,
    tokens,
    dice: null,
    sixStreak: bonusRoll ? state.sixStreak : 0,
    turn: bonusRoll ? p : (p + 1) % state.playerCount,
    winner: finishedAll ? p : null,
    moves: state.moves + 1,
    lastMessage: finishedAll
      ? `${LUDO_NAMES[p]} brought all 4 tokens home!`
      : captured
        ? `${LUDO_NAMES[p]} captured a token! Roll again.`
        : nextStep === FINISH_STEP
          ? `${LUDO_NAMES[p]} scored a token home!`
          : bonusRoll
            ? `${LUDO_NAMES[p]} rolls again!`
            : `${LUDO_NAMES[(p + 1) % state.playerCount]}'s turn.`,
  };
}

export function chooseAiLudoToken(state: LudoState): number | null {
  const movable = getMovableTokens(state);
  if (movable.length === 0) return null;
  if (state.difficulty === 'easy') return movable[Math.floor(Math.random() * movable.length)];
  const p = state.turn;
  const d = state.dice ?? 0;
  return [...movable].sort((a, b) => {
    const score = (idx: number) => {
      const s = state.tokens[p][idx];
      if (s === -1) return 40;
      const next = s + d;
      if (next === FINISH_STEP) return 100;
      if (next <= 50) {
        const g = globalRingIndex(p, next);
        for (let op = 0; op < state.playerCount; op++) {
          if (op === p) continue;
          if (!SAFE_RING.has(g) && state.tokens[op].some((os) => os >= 0 && os <= 50 && globalRingIndex(op, os) === g)) {
            return 90;
          }
        }
        if (SAFE_RING.has(g)) return 35;
      }
      return next;
    };
    return score(b) - score(a);
  })[0];
}

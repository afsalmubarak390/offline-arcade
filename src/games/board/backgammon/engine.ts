import type { Difficulty, PlayMode } from '@/core/types';

// Standard Backgammon points 0..23:
// Positive = Light (Player 1, moves 23 -> 0, bears off < 0)
// Negative = Dark (Player 2 / AI, moves 0 -> 23, bears off > 23)
export interface BackgammonState {
  points: number[]; // length 24
  barLight: number;
  barDark: number;
  offLight: number;
  offDark: number;
  turn: 'light' | 'dark';
  dice: number[]; // remaining unused die values
  selectedPoint: number | 'bar' | null;
  winner: 'light' | 'dark' | null;
  moves: number;
  lastMessage: string;
  mode: PlayMode;
  difficulty: Difficulty;
}

export function createBackgammonState(difficulty: Difficulty, mode: PlayMode): BackgammonState {
  const points = new Array<number>(24).fill(0);
  // Light (+): moves high -> low (23 -> 0)
  points[23] = 2;
  points[12] = 5;
  points[7] = 3;
  points[5] = 5;
  // Dark (-): moves low -> high (0 -> 23)
  points[0] = -2;
  points[11] = -5;
  points[16] = -3;
  points[18] = -5;

  return {
    points,
    barLight: 0,
    barDark: 0,
    offLight: 0,
    offDark: 0,
    turn: 'light',
    dice: [],
    selectedPoint: null,
    winner: null,
    moves: 0,
    lastMessage: 'Tap Roll Dice to start your turn.',
    mode,
    difficulty,
  };
}

export function rollBackgammonDice(state: BackgammonState): BackgammonState {
  if (state.winner || state.dice.length > 0) return state;
  const d1 = 1 + Math.floor(Math.random() * 6);
  const d2 = 1 + Math.floor(Math.random() * 6);
  const dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
  const next: BackgammonState = {
    ...state,
    dice,
    selectedPoint: null,
    lastMessage: `${state.turn === 'light' ? 'Light' : 'Dark'} rolled ${d1} & ${d2}${d1 === d2 ? ' (Doubles!)' : ''}.`,
  };
  if (getLegalBgMoves(next).length === 0) {
    return {
      ...next,
      dice: [],
      turn: next.turn === 'light' ? 'dark' : 'light',
      lastMessage: `${state.turn === 'light' ? 'Light' : 'Dark'} rolled ${d1} & ${d2} — no legal moves!`,
    };
  }
  return next;
}

export interface BgMove {
  from: number | 'bar';
  to: number | 'off';
  die: number;
}

function canBearOff(state: BackgammonState, player: 'light' | 'dark'): boolean {
  if (player === 'light') {
    if (state.barLight > 0) return false;
    for (let i = 6; i < 24; i++) if (state.points[i] > 0) return false;
    return true;
  }
  if (state.barDark > 0) return false;
  for (let i = 0; i < 18; i++) if (state.points[i] < 0) return false;
  return true;
}

export function getLegalBgMoves(state: BackgammonState): BgMove[] {
  if (state.dice.length === 0 || state.winner) return [];
  const p = state.turn;
  const uniqueDice = [...new Set(state.dice)];
  const moves: BgMove[] = [];
  const hasBar = p === 'light' ? state.barLight > 0 : state.barDark > 0;
  const bearOff = canBearOff(state, p);

  if (hasBar) {
    for (const die of uniqueDice) {
      const to = p === 'light' ? 24 - die : die - 1;
      const dest = state.points[to];
      if ((p === 'light' && dest >= -1) || (p === 'dark' && dest <= 1)) {
        moves.push({ from: 'bar', to, die });
      }
    }
    return moves;
  }

  for (let i = 0; i < 24; i++) {
    const val = state.points[i];
    if (p === 'light' ? val <= 0 : val >= 0) continue;
    for (const die of uniqueDice) {
      const to = p === 'light' ? i - die : i + die;
      if (p === 'light' && to < 0) {
        if (bearOff) {
          if (to === -1 || !state.points.slice(i + 1, 6).some((v) => v > 0)) {
            moves.push({ from: i, to: 'off', die });
          }
        }
      } else if (p === 'dark' && to > 23) {
        if (bearOff) {
          if (to === 24 || !state.points.slice(18, i).some((v) => v < 0)) {
            moves.push({ from: i, to: 'off', die });
          }
        }
      } else {
        const dest = state.points[to];
        if ((p === 'light' && dest >= -1) || (p === 'dark' && dest <= 1)) {
          moves.push({ from: i, to, die });
        }
      }
    }
  }
  return moves;
}

export function applyBgMove(state: BackgammonState, move: BgMove): BackgammonState {
  const p = state.turn;
  const points = [...state.points];
  let barLight = state.barLight;
  let barDark = state.barDark;
  let offLight = state.offLight;
  let offDark = state.offDark;

  if (move.from === 'bar') {
    if (p === 'light') barLight--;
    else barDark--;
  } else {
    points[move.from] += p === 'light' ? -1 : 1;
  }

  let msg = '';
  if (move.to === 'off') {
    if (p === 'light') offLight++;
    else offDark++;
    msg = `${p === 'light' ? 'Light' : 'Dark'} bore off a checker!`;
  } else {
    const dest = points[move.to];
    if (p === 'light' && dest === -1) {
      points[move.to] = 1;
      barDark++;
      msg = 'Hit a Dark blot!';
    } else if (p === 'dark' && dest === 1) {
      points[move.to] = -1;
      barLight++;
      msg = 'Hit a Light blot!';
    } else {
      points[move.to] += p === 'light' ? 1 : -1;
    }
  }

  const dieIdx = state.dice.indexOf(move.die);
  const dice = state.dice.filter((_, i) => i !== dieIdx);
  const winner: BackgammonState['winner'] = offLight >= 15 ? 'light' : offDark >= 15 ? 'dark' : null;

  const next: BackgammonState = {
    ...state,
    points,
    barLight,
    barDark,
    offLight,
    offDark,
    dice,
    selectedPoint: null,
    winner,
    moves: state.moves + 1,
    lastMessage: msg || `${p === 'light' ? 'Light' : 'Dark'} moved ${move.die}.`,
  };

  if (winner) {
    next.dice = [];
    next.lastMessage = `${winner === 'light' ? 'Light' : 'Dark'} wins the race!`;
  } else if (dice.length === 0 || getLegalBgMoves(next).length === 0) {
    next.dice = [];
    next.turn = p === 'light' ? 'dark' : 'light';
    next.lastMessage = msg || `${next.turn === 'light' ? 'Light' : 'Dark'} to roll dice.`;
  }
  return next;
}

export function getPipCount(state: BackgammonState, player: 'light' | 'dark'): number {
  let pips = player === 'light' ? state.barLight * 25 : state.barDark * 25;
  for (let i = 0; i < 24; i++) {
    const v = state.points[i];
    if (player === 'light' && v > 0) pips += v * (i + 1);
    if (player === 'dark' && v < 0) pips += Math.abs(v) * (24 - i);
  }
  return pips;
}

export function chooseAiBgMove(state: BackgammonState): BgMove | null {
  const legal = getLegalBgMoves(state);
  if (legal.length === 0) return null;
  if (state.difficulty === 'easy') return legal[Math.floor(Math.random() * legal.length)];
  // Score heuristically: bearing off > hitting blots > making safe points > advancing
  return [...legal].sort((a, b) => {
    const sc = (m: BgMove) => {
      if (m.to === 'off') return 100;
      const dest = state.points[m.to];
      let v = (typeof m.from === 'number' ? m.to - m.from : m.to) * 0.5;
      if (dest === 1) v += 35; // hit blot!
      if (dest === -1) v += 18; // make safe point!
      if (dest < -1) v += 5;
      return v;
    };
    return sc(b) - sc(a);
  })[0];
}

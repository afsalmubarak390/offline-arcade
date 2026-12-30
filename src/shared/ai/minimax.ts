export interface MinimaxOptions<TState, TMove> {
  state: TState;
  maxDepth: number;
  timeBudgetMs?: number;
  getMoves: (state: TState) => TMove[];
  applyMove: (state: TState, move: TMove) => TState;
  evaluate: (state: TState, depthRemaining: number) => number;
  isTerminal?: (state: TState) => boolean;
  /**
   * Optional move ordering comparator (higher returns first for maximizing,
   * or pass positive priority scores where larger is searched earlier).
   */
  orderMoves?: (state: TState, moves: TMove[]) => TMove[];
  /**
   * True if the player to move at the root wants to maximize `evaluate()`.
   */
  maximizing?: boolean;
  /**
   * Returns true if the current `state` is played by the maximizing player.
   * Defaults to alternating turns at each ply starting from `maximizing`.
   */
  isMaximizingPlayer?: (state: TState) => boolean;
  /**
   * Small jitter/random tie-break via deterministic or custom RNG (returns 0..1).
   */
  rng?: () => number;
}

export interface MinimaxResult<TMove> {
  move: TMove | null;
  score: number;
  depthReached: number;
  nodesSearched: number;
  timedOut: boolean;
}

class SearchTimeoutError extends Error {
  constructor() {
    super('Minimax time budget exceeded');
  }
}

/**
 * Alpha-beta minimax with iterative deepening and optional time budget.
 */
export function findBestMove<TState, TMove>(
  options: MinimaxOptions<TState, TMove>
): MinimaxResult<TMove> {
  const {
    state,
    maxDepth,
    timeBudgetMs,
    getMoves,
    applyMove,
    evaluate,
    isTerminal,
    orderMoves,
    maximizing = true,
    isMaximizingPlayer,
    rng,
  } = options;

  const rootMovesRaw = getMoves(state);
  if (rootMovesRaw.length === 0 || (isTerminal && isTerminal(state))) {
    return {
      move: null,
      score: evaluate(state, maxDepth),
      depthReached: 0,
      nodesSearched: 1,
      timedOut: false,
    };
  }

  const deadline =
    timeBudgetMs !== undefined && timeBudgetMs > 0 ? performance.now() + timeBudgetMs : null;

  let nodesSearched = 0;

  function checkTimeout(): void {
    if (deadline !== null && (nodesSearched & 63) === 0 && performance.now() >= deadline) {
      throw new SearchTimeoutError();
    }
  }

  function alphaBeta(
    curState: TState,
    depth: number,
    alpha: number,
    beta: number,
    isMaxTurn: boolean
  ): number {
    nodesSearched++;
    checkTimeout();

    if (depth <= 0 || (isTerminal && isTerminal(curState))) {
      return evaluate(curState, depth);
    }

    const rawMoves = getMoves(curState);
    if (rawMoves.length === 0) {
      return evaluate(curState, depth);
    }

    const moves = orderMoves ? orderMoves(curState, rawMoves) : rawMoves;

    if (isMaxTurn) {
      let best = Number.NEGATIVE_INFINITY;
      for (const move of moves) {
        const next = applyMove(curState, move);
        const nextIsMax = isMaximizingPlayer ? isMaximizingPlayer(next) : !isMaxTurn;
        const val = alphaBeta(next, depth - 1, alpha, beta, nextIsMax);
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }

    let best = Number.POSITIVE_INFINITY;
    for (const move of moves) {
      const next = applyMove(curState, move);
      const nextIsMax = isMaximizingPlayer ? isMaximizingPlayer(next) : !isMaxTurn;
      const val = alphaBeta(next, depth - 1, alpha, beta, nextIsMax);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  let bestMove: TMove = rootMovesRaw[0];
  let bestScore = maximizing ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  let depthReached = 0;
  let timedOut = false;

  const targetDepth = Math.max(1, Math.floor(maxDepth));
  let initialRootMoves = [...rootMovesRaw];
  if (rng) {
    // Shuffle root moves once before search so ties vary safely without
    // replacing a proven best move with a fail-low/fail-high pruned bound.
    for (let i = initialRootMoves.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = initialRootMoves[i];
      initialRootMoves[i] = initialRootMoves[j];
      initialRootMoves[j] = tmp;
    }
  }
  let orderedRootMoves = orderMoves ? orderMoves(state, initialRootMoves) : initialRootMoves;

  for (let depth = 1; depth <= targetDepth; depth++) {
    try {
      let iterBestMove = orderedRootMoves[0];
      let iterBestScore = maximizing ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
      let alpha = Number.NEGATIVE_INFINITY;
      let beta = Number.POSITIVE_INFINITY;
      const scored: Array<{ move: TMove; score: number }> = [];

      for (const move of orderedRootMoves) {
        const next = applyMove(state, move);
        const nextIsMax = isMaximizingPlayer ? isMaximizingPlayer(next) : !maximizing;
        const score = alphaBeta(next, depth - 1, alpha, beta, nextIsMax);
        scored.push({ move, score });

        const isBetter = maximizing ? score > iterBestScore : score < iterBestScore;
        if (isBetter) {
          iterBestScore = score;
          iterBestMove = move;
        }

        if (maximizing) {
          if (score > alpha) alpha = score;
        } else if (score < beta) {
          beta = score;
        }
      }

      bestMove = iterBestMove;
      bestScore = iterBestScore;
      depthReached = depth;

      // Move ordering for next deeper iteration based on previous scores
      scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
      orderedRootMoves = scored.map((entry) => entry.move);
    } catch (err) {
      if (err instanceof SearchTimeoutError) {
        timedOut = true;
        break;
      }
      throw err;
    }
  }

  return {
    move: bestMove,
    score: bestScore,
    depthReached,
    nodesSearched,
    timedOut,
  };
}

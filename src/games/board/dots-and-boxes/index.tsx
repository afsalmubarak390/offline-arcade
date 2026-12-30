import { useEffect, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  chooseAiEdge,
  createDotsAndBoxesState,
  drawEdge,
  type DotsAndBoxesState,
  type EdgeMove,
} from './engine';

function isValidSave(s: unknown): s is DotsAndBoxesState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<DotsAndBoxesState>).hEdges);
}

export default function DotsAndBoxesGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<DotsAndBoxesState>) {
  const [state, setState] = useState<DotsAndBoxesState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createDotsAndBoxesState(difficulty, mode)
  );

  useEffect(() => {
    onScoreChange(state.scores[0], {
      moves: state.moves,
      progressLabel: `P1: ${state.scores[0]} • P2: ${state.scores[1]}`,
    });
  }, [state.scores, state.moves, onScoreChange]);

  const finish = (next: DotsAndBoxesState) => {
    if (!next.winner) return;
    if (next.winner === 'draw') {
      onGameEnd({ outcome: 'draw', score: next.scores[0], moves: next.moves, winnerLabel: 'Draw!' });
    } else {
      const p1Won = next.winner === 1;
      onGameEnd({
        outcome: mode === 'pass-and-play' ? 'won' : p1Won ? 'won' : 'lost',
        score: next.scores[0] * 25 + (p1Won ? 100 : 0),
        moves: next.moves,
        winnerLabel: mode === 'pass-and-play' ? `Player ${next.winner}` : p1Won ? 'You' : 'AI',
        summary: `Final boxes: ${next.scores[0]} vs ${next.scores[1]}`,
      });
    }
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner || state.turn !== 2) return;
    const timer = setTimeout(() => {
      const move = chooseAiEdge(state);
      if (!move) return;
      const { next, claimed } = drawEdge(state, move);
      audio.play(claimed > 0 ? 'score' : 'place');
      setState(next);
      onSaveState(next, { score: next.scores[0], moves: next.moves });
      finish(next);
    }, 340);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const handleEdge = (move: EdgeMove) => {
    if (paused || state.winner) return;
    if (mode === 'vs-ai' && state.turn !== 1) return;
    audio.unlock();
    const { next, claimed } = drawEdge(state, move);
    if (next === state) return;
    audio.play(claimed > 0 ? 'score' : 'place');
    haptics.trigger(claimed > 0 ? 'medium' : 'tap');
    setState(next);
    onSaveState(next, { score: next.scores[0], moves: next.moves });
    finish(next);
  };

  const n = state.dots;
  const gridCols = n * 2 - 1;

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4 select-none">
      <div className="flex items-center gap-4 text-xs font-bold">
        <span className={`rounded-xl px-3.5 py-1.5 ${state.turn === 1 && !state.winner ? 'bg-accent-cyan text-slate-950 ring-2 ring-white/50' : 'bg-card text-accent-cyan'}`}>
          {mode === 'vs-ai' ? 'You' : 'P1'}: {state.scores[0]}
        </span>
        <span className={`rounded-xl px-3.5 py-1.5 ${state.turn === 2 && !state.winner ? 'bg-pink-500 text-white ring-2 ring-white/50' : 'bg-card text-pink-400'}`}>
          {mode === 'vs-ai' ? 'AI' : 'P2'}: {state.scores[1]}
        </span>
      </div>

      <div
        className="grid aspect-square w-full max-w-sm items-center justify-items-center rounded-2xl border border-border bg-secondary p-4 shadow-2xl"
        style={{
          gridTemplateColumns: Array.from({ length: gridCols }, (_, i) => (i % 2 === 0 ? '14px' : '1fr')).join(' '),
          gridTemplateRows: Array.from({ length: gridCols }, (_, i) => (i % 2 === 0 ? '14px' : '1fr')).join(' '),
        }}
      >
        {Array.from({ length: gridCols * gridCols }, (_, idx) => {
          const gr = Math.floor(idx / gridCols);
          const gc = idx % gridCols;
          const rEven = gr % 2 === 0;
          const cEven = gc % 2 === 0;

          if (rEven && cEven) {
            return <div key={idx} className="h-3.5 w-3.5 rounded-full bg-white shadow" />;
          }
          if (rEven && !cEven) {
            const r = gr / 2;
            const c = (gc - 1) / 2;
            const owner = state.hEdges[r][c];
            return (
              <button
                key={idx}
                type="button"
                disabled={owner !== 0 || paused || Boolean(state.winner)}
                onClick={() => handleEdge({ dir: 'h', r, c })}
                aria-label={`Horizontal edge ${r},${c}`}
                className="flex h-6 w-full items-center justify-center"
              >
                <div
                  className={`h-2 w-full rounded-full transition ${
                    owner === 1
                      ? 'bg-accent-cyan shadow-[0_0_10px_rgba(0,200,255,0.6)]'
                      : owner === 2
                        ? 'bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.6)]'
                        : 'bg-white/10 hover:bg-white/35'
                  }`}
                />
              </button>
            );
          }
          if (!rEven && cEven) {
            const r = (gr - 1) / 2;
            const c = gc / 2;
            const owner = state.vEdges[r][c];
            return (
              <button
                key={idx}
                type="button"
                disabled={owner !== 0 || paused || Boolean(state.winner)}
                onClick={() => handleEdge({ dir: 'v', r, c })}
                aria-label={`Vertical edge ${r},${c}`}
                className="flex h-full w-6 items-center justify-center"
              >
                <div
                  className={`h-full w-2 rounded-full transition ${
                    owner === 1
                      ? 'bg-accent-cyan shadow-[0_0_10px_rgba(0,200,255,0.6)]'
                      : owner === 2
                        ? 'bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.6)]'
                        : 'bg-white/10 hover:bg-white/35'
                  }`}
                />
              </button>
            );
          }
          const br = (gr - 1) / 2;
          const bc = (gc - 1) / 2;
          const owner = state.boxes[br][bc];
          return (
            <div
              key={idx}
              className={`h-full w-full rounded-md transition ${
                owner === 1
                  ? 'bg-accent-cyan/35'
                  : owner === 2
                    ? 'bg-pink-500/35'
                    : 'bg-transparent'
              }`}
            />
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">Tap between two dots to draw an edge. Completing a box grants an extra turn!</p>
    </div>
  );
}

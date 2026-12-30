import { useEffect, useRef, useState } from 'react';
import type { GameProps } from '@/core/types';
import {
  countFilledCells,
  createColorLinesState,
  extendPipeDrag,
  isPairConnected,
  samePt,
  startPipeDrag,
  type ColorLinesState,
  type GridPt,
} from './engine';

function isValidSave(s: unknown): s is ColorLinesState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<ColorLinesState>).pairs);
}

export default function ColorLinesGame({
  difficulty,
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<ColorLinesState>) {
  const [state, setState] = useState<ColorLinesState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createColorLinesState(level, difficulty)
  );
  const draggingRef = useRef(false);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const connected = state.pairs.filter(isPairConnected).length;
  const filled = countFilledCells(state.pairs);
  const total = state.size * state.size;

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      level: state.level,
      progressLabel: `${connected}/${state.pairs.length} pairs`,
    });
  }, [state.score, state.moves, state.level, connected, state.pairs.length, onScoreChange]);

  const pointFromEvent = (clientX: number, clientY: number): GridPt | null => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const c = Math.floor(((clientX - rect.left) / rect.width) * stateRef.current.size);
    const r = Math.floor(((clientY - rect.top) / rect.height) * stateRef.current.size);
    if (r < 0 || r >= stateRef.current.size || c < 0 || c >= stateRef.current.size) return null;
    return { r, c };
  };

  const finishDrag = () => {
    draggingRef.current = false;
    const ended = { ...stateRef.current, activeColorId: null };
    stateRef.current = ended;
    setState(ended);
    onSaveState(ended, { score: ended.score, moves: ended.moves, level: ended.level });
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4 select-none">
      <div className="flex w-full max-w-sm items-center justify-between text-xs text-muted">
        <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
          Pairs: <strong className="text-success">{connected}/{state.pairs.length}</strong>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={paused || state.won}
            onClick={() => {
              const cleared = {
                ...stateRef.current,
                pairs: stateRef.current.pairs.map((p) => ({ ...p, path: [] })),
                activeColorId: null,
                score: 0,
              };
              stateRef.current = cleared;
              setState(cleared);
              onSaveState(cleared, { score: 0, moves: cleared.moves, level: cleared.level });
              audio.play('click');
            }}
            className="rounded-lg border border-border bg-card px-2.5 py-1 font-bold text-ink active:scale-95 disabled:opacity-40"
          >
            Clear
          </button>
          <span className="rounded-lg bg-card px-2.5 py-1 font-semibold tabular-nums">
            Fill: <strong className="text-accent-cyan">{Math.round((filled / total) * 100)}%</strong>
          </span>
        </div>
      </div>

      <p className="text-xs font-semibold text-muted">
        {state.activeColorId !== null ? 'Keep dragging to route pipe' : 'Drag from any coloured dot to its twin'}
      </p>

      <div
        ref={gridRef}
        className="relative grid aspect-square w-full max-w-sm touch-none gap-0.5 overflow-hidden rounded-2xl border border-border bg-secondary p-1.5 shadow-xl"
        style={{ gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))` }}
        onPointerDown={(e) => {
          if (paused || stateRef.current.won) return;
          const pt = pointFromEvent(e.clientX, e.clientY);
          if (!pt) return;
          audio.unlock();
          draggingRef.current = true;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Synthetic pointer events may not have an active capture ID
          }
          const next = startPipeDrag(stateRef.current, pt);
          stateRef.current = next;
          if (next.activeColorId !== null) {
            audio.play('select');
            haptics.trigger('tap');
          }
          setState(next);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current || paused || stateRef.current.won) return;
          const pt = pointFromEvent(e.clientX, e.clientY);
          if (!pt) return;
          const { next, completed } = extendPipeDrag(stateRef.current, pt);
          if (next !== stateRef.current) {
            stateRef.current = next;
            setState(next);
            if (completed) {
              draggingRef.current = false;
              audio.play('win');
              haptics.trigger('win');
              onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
              onGameEnd({
                outcome: 'won',
                score: next.score,
                moves: next.moves,
                level: next.level,
                unlockedNextLevel: true,
                summary: `Connected all ${next.pairs.length} colour pipes!`,
              });
            }
          }
        }}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
      >
        {Array.from({ length: total }, (_, idx) => {
          const r = Math.floor(idx / state.size);
          const c = idx % state.size;
          const pt = { r, c };
          const endpoint = state.pairs.find((p) => samePt(p.start, pt) || samePt(p.end, pt));
          const pipePair = state.pairs.find((p) => p.path.some((cell) => samePt(cell, pt)));
          return (
            <div
              key={idx}
              className="relative flex items-center justify-center rounded-md bg-card/70"
              style={
                pipePair && !endpoint
                  ? { backgroundColor: `${pipePair.color}30` }
                  : undefined
              }
            >
              {pipePair && (
                <div
                  className="h-3.5 w-3.5 rounded-full opacity-90"
                  style={{ backgroundColor: pipePair.color }}
                />
              )}
              {endpoint && (
                <div
                  className={`h-7 w-7 rounded-full border-2 shadow-lg transition-transform sm:h-8 sm:w-8 ${
                    state.activeColorId === endpoint.id ? 'scale-110 border-white ring-2 ring-white/70' : 'border-white/70'
                  }`}
                  style={{
                    backgroundColor: endpoint.color,
                    boxShadow: `0 0 12px ${endpoint.color}aa`,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      <p className="text-center text-xs text-muted">
        Drag between matching coloured dots to connect every pair (fill at least 90% of the board).
      </p>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '@/core/types';
import { fitCanvasToContainer } from '@/shared/canvas';
import { useKeyboard } from '@/shared/useKeyboard';
import { useSwipe } from '@/shared/useSwipe';
import {
  createSnakeState,
  queueDirection,
  SNAKE_COLS,
  SNAKE_ROWS,
  stepSnake,
  type SnakeDir,
  type SnakeState,
} from './engine';

export default function SnakeGame({
  difficulty,
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<SnakeState>) {
  const [state, setState] = useState<SnakeState>(() => createSnakeState(difficulty));
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    onScoreChange(state.score, {
      progressLabel: state.wrapEdges ? 'Wrap Mode' : `${state.eaten} apples`,
    });
  }, [state.score, state.eaten, state.wrapEdges, onScoreChange]);

  const setDir = useCallback(
    (dir: SnakeDir) => {
      if (paused || stateRef.current.gameOver) return;
      audio.unlock();
      setState((prev) => queueDirection(prev, dir));
    },
    [paused, audio]
  );

  useKeyboard(
    (e) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') setDir('up');
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') setDir('down');
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') setDir('left');
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') setDir('right');
    },
    { paused, preventDefaultKeys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'] }
  );

  const swipe = useSwipe({ thresholdPx: 20, enabled: !paused, onSwipe: setDir });

  // Fixed tick loop
  useEffect(() => {
    if (paused || state.gameOver) return;
    const timer = setTimeout(() => {
      const { next, event } = stepSnake(stateRef.current);
      setState(next);
      if (event === 'eat') {
        audio.play('score');
        haptics.trigger('tap');
      } else if (event === 'bonus') {
        audio.play('combo');
        haptics.trigger('medium');
      } else if (event === 'crash') {
        audio.play('gameover');
        haptics.trigger('heavy');
        onGameEnd({
          outcome: 'gameover',
          score: next.score,
          summary: `Ate ${next.eaten} apples • Length ${next.snake.length}`,
        });
      }
    }, state.speedMs);
    return () => clearTimeout(timer);
  }, [state, paused, audio, haptics, onGameEnd]);

  // Render on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const logical = 324;
    const res = fitCanvasToContainer(canvas, logical, logical);
    if (!res) return;
    const { ctx } = res;
    const cell = logical / SNAKE_COLS;

    ctx.fillStyle = '#0e131b';
    ctx.fillRect(0, 0, logical, logical);

    // Subtle checker grid
    for (let r = 0; r < SNAKE_ROWS; r++) {
      for (let c = 0; c < SNAKE_COLS; c++) {
        if ((r + c) % 2 === 0) {
          ctx.fillStyle = 'rgba(255,255,255,0.03)';
          ctx.fillRect(c * cell, r * cell, cell, cell);
        }
      }
    }

    // Apple
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(state.food.x * cell + cell / 2, state.food.y * cell + cell / 2, cell * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.fillRect(state.food.x * cell + cell * 0.46, state.food.y * cell + 1, 3, 4);

    // Bonus golden fruit
    if (state.bonus) {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(state.bonus.pos.x * cell + cell / 2, state.bonus.pos.y * cell + cell / 2, cell * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Snake segments
    state.snake.forEach((seg, i) => {
      const ratio = 1 - i / Math.max(1, state.snake.length * 1.4);
      ctx.fillStyle = i === 0 ? '#4ADE80' : `rgba(34, 197, 94, ${Math.max(0.45, ratio)})`;
      ctx.beginPath();
      ctx.roundRect(seg.x * cell + 1, seg.y * cell + 1, cell - 2, cell - 2, i === 0 ? 5 : 4);
      ctx.fill();
      if (i === 0) {
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(seg.x * cell + cell * 0.35, seg.y * cell + cell * 0.35, 2, 0, Math.PI * 2);
        ctx.arc(seg.x * cell + cell * 0.68, seg.y * cell + cell * 0.35, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    if (!state.started && !state.gameOver) {
      ctx.fillStyle = 'rgba(16, 17, 20, 0.58)';
      ctx.fillRect(0, logical / 2 - 22, logical, 44);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Tap D-pad, swipe, or press Arrow to start', logical / 2, logical / 2);
    }
  }, [state]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-3 select-none">
      <div
        className="touch-none overflow-hidden rounded-2xl border-2 border-emerald-500/40 bg-[#0e131b] shadow-2xl"
        {...swipe}
      >
        <canvas ref={canvasRef} className="block" aria-label="Snake game canvas" />
      </div>

      <div className="grid grid-cols-3 gap-2" aria-label="Snake direction pad">
        <div />
        <button
          type="button"
          onClick={() => setDir('up')}
          aria-label="Up"
          className="flex h-12 w-14 items-center justify-center rounded-xl border border-border bg-card text-lg font-bold text-ink active:scale-95"
        >
          ▲
        </button>
        <div />
        <button
          type="button"
          onClick={() => setDir('left')}
          aria-label="Left"
          className="flex h-12 w-14 items-center justify-center rounded-xl border border-border bg-card text-lg font-bold text-ink active:scale-95"
        >
          ◀
        </button>
        <button
          type="button"
          onClick={() => setDir('down')}
          aria-label="Down"
          className="flex h-12 w-14 items-center justify-center rounded-xl border border-border bg-card text-lg font-bold text-ink active:scale-95"
        >
          ▼
        </button>
        <button
          type="button"
          onClick={() => setDir('right')}
          aria-label="Right"
          className="flex h-12 w-14 items-center justify-center rounded-xl border border-border bg-card text-lg font-bold text-ink active:scale-95"
        >
          ▶
        </button>
      </div>
    </div>
  );
}

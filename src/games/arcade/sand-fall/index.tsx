import { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Pencil } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { fitCanvasToContainer, pointerToLogical } from '@/shared/canvas';
import { useGameLoop } from '@/shared/useGameLoop';
import {
  createSandFallState,
  paintWall,
  SF_COLS,
  SF_ROWS,
  stepSandFall,
  type SandFallState,
} from './engine';

const CANVAS_W = 320;
const CANVAS_H = 400;

export default function SandFallGame({
  level,
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<SandFallState>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<SandFallState>(createSandFallState(level));
  const drawingRef = useRef(false);
  const [tool, setTool] = useState<'draw' | 'erase'>('draw');
  const [collected, setCollected] = useState(0);
  const goal = stateRef.current.goal;

  useEffect(() => {
    onScoreChange(collected, {
      level,
      progressLabel: `${collected}/${goal} grains`,
    });
  }, [collected, level, goal, onScoreChange]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const res = fitCanvasToContainer(canvas, CANVAS_W, CANVAS_H);
    if (!res) return;
    const { ctx } = res;
    const s = stateRef.current;
    const cw = CANVAS_W / SF_COLS;
    const ch = CANVAS_H / SF_ROWS;

    ctx.fillStyle = '#0f1119';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Emitter spout
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect((s.emitterX - 3) * cw, 0, 6 * cw, 3 * ch);

    // Bucket fill zone highlight
    ctx.fillStyle = 'rgba(34,197,94,0.18)';
    ctx.fillRect(s.bucketX * cw, (SF_ROWS - 12) * ch, s.bucketW * cw, 12 * ch);

    const g = s.grid;
    for (let y = 0; y < SF_ROWS; y++) {
      for (let x = 0; x < SF_COLS; x++) {
        const val = g[y * SF_COLS + x];
        if (val === 0) continue;
        if (val === 1) ctx.fillStyle = (x + y) % 2 === 0 ? '#FBBF24' : '#F59E0B';
        else if (val === 2) ctx.fillStyle = '#64748B';
        else ctx.fillStyle = '#00C8FF';
        ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
      }
    }
  }, []);

  useEffect(() => { draw(); }, [draw]);

  useGameLoop(
    () => {
      const outcome = stepSandFall(stateRef.current);
      draw();
      if (stateRef.current.collected !== collected) {
        setCollected(stateRef.current.collected);
      }
      if (outcome === 'won') {
        audio.play('win');
        haptics.trigger('win');
        onGameEnd({
          outcome: 'won',
          score: stateRef.current.collected * 2 + level * 50,
          level,
          unlockedNextLevel: true,
          summary: `Collected ${stateRef.current.collected} grains in the goal bucket!`,
        });
      } else if (outcome === 'lost') {
        audio.play('gameover');
        haptics.trigger('heavy');
        onGameEnd({
          outcome: 'lost',
          score: stateRef.current.collected,
          level,
          summary: `Collected ${stateRef.current.collected}/${stateRef.current.goal} grains.`,
        });
      }
    },
    { paused }
  );

  const paintAt = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = pointerToLogical(canvas, clientX, clientY, CANVAS_W, CANVAS_H);
    const gx = Math.floor((pt.x / CANVAS_W) * SF_COLS);
    const gy = Math.floor((pt.y / CANVAS_H) * SF_ROWS);
    paintWall(stateRef.current, gx, gy, tool === 'erase' ? 4 : 2);
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-xs items-center justify-between text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1.5 font-bold text-warning tabular-nums">
          Goal: {collected}/{goal}
        </span>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => { setTool('draw'); stateRef.current.tool = 'draw'; }}
            aria-pressed={tool === 'draw'}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold ${
              tool === 'draw' ? 'bg-accent-cyan text-slate-950' : 'bg-card text-muted'
            }`}
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Draw
          </button>
          <button
            type="button"
            onClick={() => { setTool('erase'); stateRef.current.tool = 'erase'; }}
            aria-pressed={tool === 'erase'}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold ${
              tool === 'erase' ? 'bg-rose-500 text-white' : 'bg-card text-muted'
            }`}
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            Erase
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border-2 border-amber-500/40 shadow-2xl touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (paused) return;
            audio.unlock();
            drawingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            paintAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current || paused) return;
            paintAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => { drawingRef.current = false; }}
          onPointerCancel={() => { drawingRef.current = false; }}
          aria-label="Sand Fall particle canvas"
          className="block cursor-crosshair"
        />
      </div>

      <p className="text-center text-xs text-muted">Draw cyan ramps to funnel golden sand into the green bucket</p>
    </div>
  );
}

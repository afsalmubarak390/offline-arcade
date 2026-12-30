import { useCallback, useEffect, useRef, useState } from 'react';
import { Wind } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { fitCanvasToContainer, pointerToLogical } from '@/shared/canvas';
import { useGameLoop } from '@/shared/useGameLoop';
import {
  AR_H,
  AR_W,
  createArcheryState,
  releaseArrow,
  TARGET_R,
  TARGET_Y,
  type ArcheryState,
} from './engine';

export default function ArcheryGame({
  difficulty,
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<ArcheryState>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<ArcheryState>(() => createArcheryState(difficulty));
  const aimRef = useRef({ x: AR_W / 2, y: TARGET_Y, drawing: false });
  const targetXRef = useRef(AR_W / 2);
  const phaseRef = useRef(0);

  useEffect(() => {
    onScoreChange(state.score, {
      progressLabel: `${state.arrowsLeft} arrows left`,
    });
  }, [state.score, state.arrowsLeft, onScoreChange]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const res = fitCanvasToContainer(canvas, AR_W, AR_H);
    if (!res) return;
    const { ctx } = res;
    const tx = targetXRef.current;

    // Sky & range backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, AR_H);
    bg.addColorStop(0, '#0ea5e9');
    bg.addColorStop(0.55, '#1e3a5f');
    bg.addColorStop(0.56, '#14532d');
    bg.addColorStop(1, '#0b2f19');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, AR_W, AR_H);

    // Stand legs
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(tx - 48, TARGET_Y + 60); ctx.lineTo(tx - 65, TARGET_Y + 135);
    ctx.moveTo(tx + 48, TARGET_Y + 60); ctx.lineTo(tx + 65, TARGET_Y + 135);
    ctx.stroke();

    // Concentric rings
    const rings: Array<[number, string]> = [
      [1.0, '#ffffff'],
      [0.82, '#1e293b'],
      [0.64, '#38bdf8'],
      [0.46, '#ef4444'],
      [0.28, '#facc15'],
      [0.14, '#ef4444'],
    ];
    for (const [r, col] of rings) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(tx, TARGET_Y, TARGET_R * r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Embedded arrows
    for (const h of state.hits.slice(-5)) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(h.x, h.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.stroke();
    }

    // Bowstring reticle
    if (!state.done) {
      const swayX = Math.sin(phaseRef.current * 2.2) * (difficulty === 'hard' ? 14 : 7);
      const swayY = Math.cos(phaseRef.current * 1.7) * (difficulty === 'hard' ? 10 : 5);
      const rx = aimRef.current.x + swayX;
      const ry = aimRef.current.y + swayY;
      ctx.strokeStyle = aimRef.current.drawing ? '#facc15' : '#00C8FF';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(rx, ry, aimRef.current.drawing ? 9 : 16, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx - 20, ry); ctx.lineTo(rx + 20, ry);
      ctx.moveTo(rx, ry - 20); ctx.lineTo(rx, ry + 20);
      ctx.stroke();
    }
  }, [state.hits, state.done, difficulty]);

  useGameLoop(
    (dtMs) => {
      phaseRef.current += dtMs / 1000;
      if (difficulty === 'hard') {
        targetXRef.current = AR_W / 2 + Math.sin(phaseRef.current * 1.4) * 52;
      } else {
        targetXRef.current = AR_W / 2;
      }
      draw();
    },
    { paused }
  );

  const shootAt = (x: number, y: number) => {
    if (paused || state.done) return;
    audio.unlock();
    const swayX = Math.sin(phaseRef.current * 2.2) * (difficulty === 'hard' ? 14 : 7);
    const swayY = Math.cos(phaseRef.current * 1.7) * (difficulty === 'hard' ? 10 : 5);
    const next = releaseArrow({ ...state, targetX: targetXRef.current }, x + swayX, y + swayY);
    audio.play(next.lastPoints === 10 ? 'win' : next.lastPoints && next.lastPoints > 0 ? 'score' : 'invalid');
    haptics.trigger(next.lastPoints === 10 ? 'success' : 'light');
    setState(next);
    if (next.done) {
      onGameEnd({
        outcome: next.score >= 50 ? 'won' : 'gameover',
        score: next.score,
        moves: 10,
        summary: `Scored ${next.score}/100 across 10 arrows!`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-xs items-center justify-between text-xs font-bold">
        <span className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1.5 text-sky-300 tabular-nums">
          <Wind className="h-3.5 w-3.5" aria-hidden="true" />
          Wind {state.windX > 0 ? '→' : '←'}{Math.abs(state.windX).toFixed(1)} {state.windY > 0 ? '↓' : '↑'}{Math.abs(state.windY).toFixed(1)}
        </span>
        <span className="rounded-lg bg-card px-2.5 py-1.5 text-warning tabular-nums">
          {state.lastPoints !== null ? `Last: +${state.lastPoints}` : `${state.arrowsLeft} left`}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border-2 border-sky-400/40 shadow-2xl touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (paused || state.done) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            const pt = pointerToLogical(e.currentTarget, e.clientX, e.clientY, AR_W, AR_H);
            aimRef.current = { x: pt.x, y: pt.y, drawing: true };
          }}
          onPointerMove={(e) => {
            const pt = pointerToLogical(e.currentTarget, e.clientX, e.clientY, AR_W, AR_H);
            aimRef.current.x = pt.x;
            aimRef.current.y = pt.y;
          }}
          onPointerUp={() => {
            if (!aimRef.current.drawing) return;
            aimRef.current.drawing = false;
            shootAt(aimRef.current.x, aimRef.current.y);
          }}
          aria-label="Archery range canvas"
          className="block cursor-crosshair"
        />
      </div>

      <p className="text-center text-xs text-muted">Hold and drag to adjust for wind drift, then release to fire an arrow!</p>
    </div>
  );
}

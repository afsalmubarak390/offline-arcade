import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '@/core/types';
import { fitCanvasToContainer, pointerToLogical } from '@/shared/canvas';
import { useGameLoop } from '@/shared/useGameLoop';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  createFruitMergeState,
  DANGER_Y,
  dropFruit,
  FM_H,
  FM_W,
  FRUIT_TIERS,
  stepFruitMerge,
  type FruitMergeState,
} from './engine';

export default function FruitMergeGame({
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<FruitMergeState>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<FruitMergeState>(createFruitMergeState());
  const [hud, setHud] = useState({ score: 0, nextTier: stateRef.current.nextTier });

  useEffect(() => {
    onScoreChange(hud.score, {
      progressLabel: `Next: ${FRUIT_TIERS[hud.nextTier].label}`,
    });
  }, [hud.score, hud.nextTier, onScoreChange]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const res = fitCanvasToContainer(canvas, FM_W, FM_H);
    if (!res) return;
    const { ctx } = res;
    const s = stateRef.current;

    ctx.fillStyle = '#1b1626';
    ctx.fillRect(0, 0, FM_W, FM_H);

    // Warning line
    ctx.strokeStyle = s.dangerTimer > 0 ? '#EF4444' : 'rgba(245,158,11,0.45)';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, DANGER_Y);
    ctx.lineTo(FM_W, DANGER_Y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Aim guide & preview fruit
    const spec = FRUIT_TIERS[s.currentTier];
    const ax = Math.max(spec.r + 4, Math.min(FM_W - spec.r - 4, s.aimX));
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(ax, 42);
    ctx.lineTo(ax, FM_H);
    ctx.stroke();

    if (s.cooldownSec <= 0 && !s.gameOver) {
      ctx.fillStyle = spec.color;
      ctx.beginPath();
      ctx.arc(ax, 38, spec.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.max(12, Math.round(spec.r * 1.1))}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(spec.label, ax, 39);
    }

    // Active fruits
    for (const f of s.fruits) {
      const fSpec = FRUIT_TIERS[f.tier];
      ctx.fillStyle = fSpec.color;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = `${Math.max(12, Math.round(f.r * 1.1))}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fSpec.label, f.x, f.y + 1);
    }
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  useGameLoop(
    (dtMs) => {
      const { next, merged, overflow } = stepFruitMerge(stateRef.current, dtMs / 1000);
      stateRef.current = next;
      draw();
      if (merged) {
        audio.play('merge');
        haptics.trigger('light');
        setHud({ score: next.score, nextTier: next.nextTier });
      }
      if (overflow) {
        audio.play('gameover');
        haptics.trigger('heavy');
        onGameEnd({
          outcome: 'gameover',
          score: next.score,
          summary: `Jar overflowed! Final score: ${next.score}`,
        });
      }
    },
    { paused }
  );

  const handleDrop = useCallback(() => {
    if (paused || stateRef.current.gameOver) return;
    audio.unlock();
    const next = dropFruit(stateRef.current);
    if (next !== stateRef.current) {
      stateRef.current = next;
      audio.play('tap');
      setHud({ score: next.score, nextTier: next.nextTier });
    }
  }, [paused, audio]);

  useKeyboard(
    (e) => {
      if (e.key === 'ArrowLeft') stateRef.current = { ...stateRef.current, aimX: Math.max(20, stateRef.current.aimX - 18) };
      else if (e.key === 'ArrowRight') stateRef.current = { ...stateRef.current, aimX: Math.min(FM_W - 20, stateRef.current.aimX + 18) };
      else if (e.key === ' ' || e.key === 'Enter') handleDrop();
    },
    { paused, preventDefaultKeys: ['ArrowLeft', 'ArrowRight', ' '] }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="overflow-hidden rounded-2xl border-2 border-orange-500/40 bg-[#1b1626] shadow-2xl touch-none">
        <canvas
          ref={canvasRef}
          onPointerMove={(e) => {
            const pt = pointerToLogical(e.currentTarget, e.clientX, e.clientY, FM_W, FM_H);
            stateRef.current = { ...stateRef.current, aimX: pt.x };
          }}
          onPointerDown={(e) => {
            const pt = pointerToLogical(e.currentTarget, e.clientX, e.clientY, FM_W, FM_H);
            stateRef.current = { ...stateRef.current, aimX: pt.x };
          }}
          onPointerUp={handleDrop}
          aria-label="Fruit Merge drop container"
          className="block cursor-crosshair"
        />
      </div>
      <p className="text-center text-xs text-muted">Slide across the jar to aim, release to drop and merge matching fruits</p>
    </div>
  );
}

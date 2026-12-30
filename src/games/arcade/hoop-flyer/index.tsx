import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '@/core/types';
import { fitCanvasToContainer } from '@/shared/canvas';
import { useGameLoop } from '@/shared/useGameLoop';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  createHoopFlyerState,
  flapBall,
  HF_H,
  HF_W,
  stepHoopFlyer,
  type HoopFlyerState,
} from './engine';

export default function HoopFlyerGame({
  difficulty,
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<HoopFlyerState>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<HoopFlyerState>(createHoopFlyerState(difficulty));
  const [hud, setHud] = useState({ score: 0, streak: 0, started: false });

  useEffect(() => {
    onScoreChange(hud.score, {
      progressLabel: hud.streak >= 3 ? `${hud.streak}× Swish!` : undefined,
    });
  }, [hud.score, hud.streak, onScoreChange]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const res = fitCanvasToContainer(canvas, HF_W, HF_H);
    if (!res) return;
    const { ctx } = res;
    const s = stateRef.current;

    // Sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, HF_H);
    sky.addColorStop(0, '#13162b');
    sky.addColorStop(1, '#261b3a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, HF_W, HF_H);

    // Floor strip
    ctx.fillStyle = '#3b2416';
    ctx.fillRect(0, HF_H - 16, HF_W, 16);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(0, HF_H - 16, HF_W, 3);

    // Hoops (vertical posts + glowing orange ring gap)
    for (const h of s.hoops) {
      const top = h.y - h.gap / 2;
      const bot = h.y + h.gap / 2;
      ctx.fillStyle = '#334155';
      ctx.fillRect(h.x - 6, 0, 12, top);
      ctx.fillRect(h.x - 6, bot, 12, HF_H - 16 - bot);

      // Rim lip
      ctx.fillStyle = h.passed ? '#22C55E' : '#FB923C';
      ctx.fillRect(h.x - 16, top - 6, 32, 8);
      ctx.fillRect(h.x - 16, bot - 2, 32, 8);

      // Net lines
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(h.x - 12, top + 2);
      ctx.lineTo(h.x - 7, top + 24);
      ctx.moveTo(h.x + 12, top + 2);
      ctx.lineTo(h.x + 7, top + 24);
      ctx.stroke();
    }

    // Basketball
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(s.ballX, s.ballY, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(s.ballX - 13, s.ballY);
    ctx.lineTo(s.ballX + 13, s.ballY);
    ctx.stroke();

    if (!s.started && !s.gameOver) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Tap or press Space to launch!', HF_W / 2, HF_H * 0.34);
    }
  }, []);

  useEffect(() => {
    draw();
  }, [draw]);

  useGameLoop(
    (dtMs) => {
      const { next, event } = stepHoopFlyer(stateRef.current, dtMs / 1000);
      stateRef.current = next;
      draw();
      if (event === 'score') {
        audio.play('score');
        haptics.trigger('tap');
        setHud({ score: next.score, streak: next.streak, started: true });
      } else if (event === 'crash') {
        audio.play('gameover');
        haptics.trigger('heavy');
        onGameEnd({
          outcome: 'gameover',
          score: next.score,
          summary: `Cleared hoops with max streak ${next.streak}!`,
        });
      }
    },
    { paused }
  );

  const handleTap = useCallback(() => {
    if (paused || stateRef.current.gameOver) return;
    audio.unlock();
    stateRef.current = flapBall(stateRef.current);
    audio.play('bounce');
    haptics.trigger('tap');
    setHud((h) => ({ ...h, started: true }));
  }, [paused, audio, haptics]);

  useKeyboard(
    (e) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') handleTap();
    },
    { paused, preventDefaultKeys: [' ', 'ArrowUp'] }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <button
        type="button"
        onPointerDown={handleTap}
        aria-label="Tap to flap basketball"
        className="overflow-hidden rounded-2xl border-2 border-orange-500/40 shadow-2xl touch-none"
      >
        <canvas ref={canvasRef} className="block" />
      </button>
      <p className="text-center text-xs text-muted">Tap anywhere or press Space to fly through hoops</p>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '@/core/types';
import { fitCanvasToContainer, pointerToLogical } from '@/shared/canvas';
import { useGameLoop } from '@/shared/useGameLoop';
import {
  BALL_R,
  createPoolState,
  performAiPoolShot,
  PL_H,
  PL_W,
  POCKET_R,
  POCKETS,
  shootCueBall,
  stepPool,
  type PoolState,
} from './engine';

export default function PoolGame({
  difficulty,
  mode,
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<PoolState>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<PoolState>(createPoolState(difficulty, mode));
  const aimRef = useRef<{ x: number; y: number } | null>(null);
  const [hud, setHud] = useState({ p0: 0, p1: 0, turn: 0, msg: stateRef.current.lastMessage });

  useEffect(() => {
    onScoreChange(hud.p0, {
      progressLabel: `P1:${hud.p0} • P2:${hud.p1}`,
    });
  }, [hud.p0, hud.p1, onScoreChange]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const res = fitCanvasToContainer(canvas, PL_W, PL_H);
    if (!res) return;
    const { ctx } = res;
    const s = stateRef.current;

    // Felt & wood rail
    ctx.fillStyle = '#5a3216';
    ctx.fillRect(0, 0, PL_W, PL_H);
    ctx.fillStyle = '#0f6a44';
    ctx.fillRect(10, 10, PL_W - 20, PL_H - 20);

    // Pockets
    ctx.fillStyle = '#090b10';
    for (const pk of POCKETS) {
      ctx.beginPath(); ctx.arc(pk.x, pk.y, POCKET_R, 0, Math.PI * 2); ctx.fill();
    }

    // Aim trajectory
    const cue = s.balls[0];
    if (aimRef.current && cue && !s.moving) {
      const dx = cue.x - aimRef.current.x;
      const dy = cue.y - aimRef.current.y;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cue.x, cue.y);
      ctx.lineTo(cue.x + dx * 2.2, cue.y + dy * 2.2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Balls
    for (const b of s.balls) {
      if (b.potted) continue;
      ctx.fillStyle = b.color;
      ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); ctx.fill();
      if (b.num >= 9) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R * 0.52, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (b.num > 0) {
        ctx.fillStyle = b.num === 8 ? '#ffffff' : '#0f172a';
        ctx.font = 'bold 8px system-ui';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.num), b.x, b.y + 0.5);
      }
    }
  }, []);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || stateRef.current.winner !== null) return;
    if (hud.turn === 1 && !stateRef.current.moving) {
      const timer = setTimeout(() => {
        if (!stateRef.current.moving && stateRef.current.turn === 1 && stateRef.current.winner === null) {
          performAiPoolShot(stateRef.current);
          audio.play('click');
        }
      }, 700);
      return () => clearTimeout(timer);
    }
  }, [hud.turn, paused, mode, audio]);

  useGameLoop(
    (dtMs) => {
      const ev = stepPool(stateRef.current, dtMs / 1000);
      draw();
      const s = stateRef.current;
      if (ev === 'pocket') {
        audio.play('score');
        haptics.trigger('light');
      } else if (ev === 'settled') {
        setHud({ p0: s.pocketedCount[0], p1: s.pocketedCount[1], turn: s.turn, msg: s.lastMessage });
      } else if (ev === 'win' || ev === 'scratch-8') {
        const p0Won = s.winner === 0;
        audio.play(p0Won ? 'win' : 'lose');
        haptics.trigger(p0Won ? 'win' : 'heavy');
        setHud({ p0: s.pocketedCount[0], p1: s.pocketedCount[1], turn: s.turn, msg: s.lastMessage });
        onGameEnd({
          outcome: mode === 'pass-and-play' ? 'won' : p0Won ? 'won' : 'lost',
          score: s.pocketedCount[0] * 50 + (p0Won ? 200 : 0),
          moves: s.shots,
          winnerLabel: mode === 'pass-and-play' ? `Player ${(s.winner ?? 0) + 1}` : p0Won ? 'You' : 'AI',
          summary: s.lastMessage,
        });
      }
    },
    { paused }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-xs items-center justify-between text-xs font-bold">
        <span className={`rounded-xl px-3 py-1 ${hud.turn === 0 ? 'bg-emerald-500 text-slate-950' : 'bg-card text-muted'}`}>
          {mode === 'vs-ai' ? 'You' : 'P1'}: {hud.p0}
        </span>
        <span className={`rounded-xl px-3 py-1 ${hud.turn === 1 ? 'bg-rose-500 text-white' : 'bg-card text-muted'}`}>
          {mode === 'vs-ai' ? 'AI' : 'P2'}: {hud.p1}
        </span>
      </div>
      <p className="text-center text-xs text-emerald-200">{hud.msg}</p>
      <div className="overflow-hidden rounded-2xl border-2 border-amber-800/80 shadow-2xl touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            const s = stateRef.current;
            if (paused || s.moving || s.winner !== null) return;
            if (mode === 'vs-ai' && s.turn !== 0) return;
            audio.unlock();
            e.currentTarget.setPointerCapture(e.pointerId);
            aimRef.current = pointerToLogical(e.currentTarget, e.clientX, e.clientY, PL_W, PL_H);
          }}
          onPointerMove={(e) => {
            if (!aimRef.current) return;
            aimRef.current = pointerToLogical(e.currentTarget, e.clientX, e.clientY, PL_W, PL_H);
          }}
          onPointerUp={() => {
            const aim = aimRef.current;
            aimRef.current = null;
            if (!aim) return;
            const s = stateRef.current;
            const cue = s.balls[0];
            shootCueBall(s, (cue.x - aim.x) * 4.8, (cue.y - aim.y) * 4.8);
            audio.play('click');
            haptics.trigger('medium');
          }}
          aria-label="8-ball Pool table"
          className="block cursor-crosshair"
        />
      </div>
      <p className="text-center text-xs text-muted">Pull back anywhere on the table to line up the cue ball and shoot!</p>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameProps } from '@/core/types';
import { fitCanvasToContainer, pointerToLogical } from '@/shared/canvas';
import { useGameLoop } from '@/shared/useGameLoop';
import {
  createSoccerPoolState,
  GOAL_W,
  performAiKick,
  resetKickoff,
  shootDisc,
  SP_H,
  SP_W,
  stepSoccerPool,
  type SoccerPoolState,
} from './engine';

export default function SoccerPoolGame({
  difficulty,
  mode,
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<SoccerPoolState>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<SoccerPoolState>(createSoccerPoolState(difficulty, mode));
  const dragRef = useRef<{ id: string; startX: number; startY: number; curX: number; curY: number } | null>(null);
  const [hud, setHud] = useState({ s0: 0, s1: 0, turn: 0, banner: '' });

  useEffect(() => {
    onScoreChange(hud.s0, {
      progressLabel: `Blue ${hud.s0} – ${hud.s1} Coral`,
    });
  }, [hud.s0, hud.s1, onScoreChange]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const res = fitCanvasToContainer(canvas, SP_W, SP_H);
    if (!res) return;
    const { ctx } = res;
    const s = stateRef.current;

    // Pitch stripes
    for (let y = 0; y < SP_H; y += 44) {
      ctx.fillStyle = (y / 44) % 2 === 0 ? '#156b43' : '#115938';
      ctx.fillRect(0, y, SP_W, 44);
    }

    // Center line & circle
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, SP_H / 2); ctx.lineTo(SP_W, SP_H / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(SP_W / 2, SP_H / 2, 42, 0, Math.PI * 2); ctx.stroke();

    // Goals
    const gl = (SP_W - GOAL_W) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(gl, 0, GOAL_W, 8);
    ctx.fillRect(gl, SP_H - 8, GOAL_W, 8);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(gl, -2, GOAL_W, 10);
    ctx.strokeRect(gl, SP_H - 8, GOAL_W, 10);

    // Drag slingshot line
    if (dragRef.current) {
      const d = s.discs.find((x) => x.id === dragRef.current!.id);
      if (d) {
        const vx = d.x - dragRef.current.curX;
        const vy = d.y - dragRef.current.curY;
        ctx.strokeStyle = '#00C8FF';
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x + vx * 1.4, d.y + vy * 1.4);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Discs & ball
    for (const d of s.discs) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      if (d.team === 'ball') {
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.fillStyle = d.team === 0 ? '#3B82F6' : '#F43F5E';
        ctx.fill();
        ctx.strokeStyle = d.team === s.turn && !s.moving ? '#FDE047' : '#ffffff';
        ctx.lineWidth = d.team === s.turn && !s.moving ? 3 : 2;
        ctx.stroke();
      }
    }
  }, []);

  useEffect(() => { draw(); }, [draw]);

  // AI turn trigger
  useEffect(() => {
    if (paused || mode === 'pass-and-play' || stateRef.current.winner !== null) return;
    if (hud.turn === 1 && !stateRef.current.moving) {
      const timer = setTimeout(() => {
        if (!stateRef.current.moving && stateRef.current.turn === 1 && stateRef.current.winner === null) {
          performAiKick(stateRef.current);
          audio.play('bounce');
        }
      }, 650);
      return () => clearTimeout(timer);
    }
  }, [hud.turn, paused, mode, audio]);

  useGameLoop(
    (dtMs) => {
      const ev = stepSoccerPool(stateRef.current, dtMs / 1000);
      draw();
      if (ev === 'goal0' || ev === 'goal1') {
        audio.play('score');
        haptics.trigger('win');
        const s = stateRef.current;
        if (s.winner !== null) {
          const p0Won = s.winner === 0;
          setHud({ s0: s.scores[0], s1: s.scores[1], turn: s.turn, banner: 'GOAL!' });
          onGameEnd({
            outcome: mode === 'pass-and-play' ? 'won' : p0Won ? 'won' : 'lost',
            score: s.scores[0] * 100 + (p0Won ? 200 : 0),
            moves: s.moves,
            winnerLabel: p0Won ? 'Blue FC' : 'Coral FC',
            summary: `Full time: Blue FC ${s.scores[0]} – ${s.scores[1]} Coral FC`,
          });
        } else {
          stateRef.current = resetKickoff(s.scores, ev === 'goal0' ? 1 : 0, mode, difficulty, s.moves);
          setHud({ s0: stateRef.current.scores[0], s1: stateRef.current.scores[1], turn: stateRef.current.turn, banner: ev === 'goal0' ? 'Blue FC Goal!' : 'Coral FC Goal!' });
        }
      } else if (ev === 'settled') {
        const s = stateRef.current;
        setHud({ s0: s.scores[0], s1: s.scores[1], turn: s.turn, banner: '' });
      }
    },
    { paused }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-xs items-center justify-between text-xs font-extrabold">
        <span className={`rounded-xl px-3 py-1.5 ${hud.turn === 0 ? 'bg-blue-500 text-white' : 'bg-card text-blue-300'}`}>
          Blue FC: {hud.s0}
        </span>
        <span className="text-warning">{hud.banner || 'First to 3'}</span>
        <span className={`rounded-xl px-3 py-1.5 ${hud.turn === 1 ? 'bg-rose-500 text-white' : 'bg-card text-rose-300'}`}>
          Coral FC: {hud.s1}
        </span>
      </div>

      <div className="overflow-hidden rounded-2xl border-4 border-white/60 shadow-2xl touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            const s = stateRef.current;
            if (paused || s.moving || s.winner !== null) return;
            if (mode === 'vs-ai' && s.turn !== 0) return;
            audio.unlock();
            const pt = pointerToLogical(e.currentTarget, e.clientX, e.clientY, SP_W, SP_H);
            const hit = s.discs.find((d) => d.team === s.turn && Math.hypot(d.x - pt.x, d.y - pt.y) <= d.r + 12);
            if (hit) {
              e.currentTarget.setPointerCapture(e.pointerId);
              dragRef.current = { id: hit.id, startX: hit.x, startY: hit.y, curX: pt.x, curY: pt.y };
            }
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            const pt = pointerToLogical(e.currentTarget, e.clientX, e.clientY, SP_W, SP_H);
            dragRef.current.curX = pt.x;
            dragRef.current.curY = pt.y;
          }}
          onPointerUp={() => {
            const drag = dragRef.current;
            dragRef.current = null;
            if (!drag) return;
            const s = stateRef.current;
            const d = s.discs.find((x) => x.id === drag.id);
            if (!d) return;
            shootDisc(s, d.id, (d.x - drag.curX) * 5.2, (d.y - drag.curY) * 5.2);
            audio.play('bounce');
            haptics.trigger('medium');
          }}
          aria-label="Soccer Pool pitch"
          className="block cursor-grab"
        />
      </div>
      <p className="text-center text-xs text-muted">Drag back from a highlighted striker and release to kick!</p>
    </div>
  );
}

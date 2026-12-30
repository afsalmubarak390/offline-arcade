import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { fitCanvasToContainer } from '@/shared/canvas';
import { useGameLoop } from '@/shared/useGameLoop';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  applyDartThrow,
  BOARD_R,
  BOARD_SIZE,
  createDartsState,
  SECTORS,
  simulateAiThrow,
  type DartsState,
} from './engine';

export default function DartsGame({
  difficulty,
  mode,
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<DartsState>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [state, setState] = useState<DartsState>(() => createDartsState(difficulty, mode));
  const aimRef = useRef({ t: 0, x: 0, y: 0 });
  const speedMult = difficulty === 'hard' ? 2.4 : difficulty === 'medium' ? 1.85 : 1.3;

  useEffect(() => {
    onScoreChange(state.scores[0], {
      moves: state.throwsTotal,
      progressLabel: `P1 ${state.scores[0]} • P2 ${state.scores[1]}`,
    });
  }, [state.scores, state.throwsTotal, onScoreChange]);

  const finish = useCallback(
    (next: DartsState) => {
      if (next.winner === null) return;
      const p1Won = next.winner === 0;
      onGameEnd({
        outcome: mode === 'pass-and-play' ? 'won' : p1Won ? 'won' : 'lost',
        score: p1Won ? Math.max(100, 500 - next.throwsTotal * 12) : 0,
        moves: next.throwsTotal,
        winnerLabel: mode === 'pass-and-play' ? `Player ${next.winner + 1}` : p1Won ? 'You' : 'AI',
        summary: next.lastMessage,
      });
    },
    [mode, onGameEnd]
  );

  // AI turn
  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner !== null || state.turn !== 1) return;
    const timer = setTimeout(() => {
      const { dx, dy } = simulateAiThrow(difficulty);
      const next = applyDartThrow(state, dx, dy);
      audio.play('place');
      setState(next);
      finish(next);
    }, 550);
    return () => clearTimeout(timer);
  }, [state, paused, mode, difficulty, audio, finish]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const res = fitCanvasToContainer(canvas, BOARD_SIZE, BOARD_SIZE);
    if (!res) return;
    const { ctx } = res;
    const cx = BOARD_SIZE / 2;
    const cy = BOARD_SIZE / 2;

    ctx.fillStyle = '#141720';
    ctx.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);

    // Outer backing circle
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, BOARD_R + 12, 0, Math.PI * 2);
    ctx.fill();

    // 20 sectors
    for (let i = 0; i < 20; i++) {
      const a0 = -Math.PI / 2 - Math.PI / 20 + i * (Math.PI / 10);
      const a1 = a0 + Math.PI / 10;
      const even = i % 2 === 0;

      // Double ring
      ctx.fillStyle = even ? '#EF4444' : '#22C55E';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, BOARD_R, a0, a1); ctx.fill();
      // Main outer
      ctx.fillStyle = even ? '#111827' : '#f1e7d0';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, BOARD_R * 0.9, a0, a1); ctx.fill();
      // Treble ring
      ctx.fillStyle = even ? '#EF4444' : '#22C55E';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, BOARD_R * 0.66, a0, a1); ctx.fill();
      // Main inner
      ctx.fillStyle = even ? '#111827' : '#f1e7d0';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, BOARD_R * 0.56, a0, a1); ctx.fill();

      // Label
      const mid = (a0 + a1) / 2;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(SECTORS[i]), cx + Math.cos(mid) * (BOARD_R + 6), cy + Math.sin(mid) * (BOARD_R + 6));
    }

    // Bullseyes
    ctx.fillStyle = '#22C55E';
    ctx.beginPath(); ctx.arc(cx, cy, BOARD_R * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath(); ctx.arc(cx, cy, BOARD_R * 0.08, 0, Math.PI * 2); ctx.fill();

    // Recent darts
    for (const h of state.recentHits.slice(-3)) {
      ctx.fillStyle = '#00C8FF';
      ctx.beginPath(); ctx.arc(h.x, h.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.stroke();
    }

    // Moving crosshair
    if (state.winner === null && (mode === 'pass-and-play' || state.turn === 0)) {
      const tx = cx + aimRef.current.x;
      const ty = cy + aimRef.current.y;
      ctx.strokeStyle = '#00C8FF';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tx, ty, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx - 16, ty); ctx.lineTo(tx + 16, ty);
      ctx.moveTo(tx, ty - 16); ctx.lineTo(tx, ty + 16);
      ctx.stroke();
    }
  }, [state.recentHits, state.winner, state.turn, mode]);

  useGameLoop(
    (dtMs) => {
      aimRef.current.t += (dtMs / 1000) * speedMult;
      aimRef.current.x = Math.sin(aimRef.current.t * 1.45) * (BOARD_R * 0.72);
      aimRef.current.y = Math.cos(aimRef.current.t * 1.05) * (BOARD_R * 0.72);
      draw();
    },
    { paused }
  );

  const handleThrow = useCallback(() => {
    if (paused || state.winner !== null) return;
    if (mode === 'vs-ai' && state.turn !== 0) return;
    audio.unlock();
    const next = applyDartThrow(state, aimRef.current.x, aimRef.current.y);
    audio.play(next.winner !== null ? 'win' : 'capture');
    haptics.trigger('medium');
    setState(next);
    finish(next);
  }, [paused, state, mode, audio, haptics, finish]);

  useKeyboard(
    (e) => {
      if (e.key === ' ' || e.key === 'Enter') handleThrow();
    },
    { paused, preventDefaultKeys: [' '] }
  );

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-xs items-center justify-between text-xs font-bold">
        <span className={`rounded-xl px-3 py-1.5 ${state.turn === 0 ? 'bg-accent text-white' : 'bg-card text-muted'}`}>
          {mode === 'vs-ai' ? 'You' : 'P1'}: {state.scores[0]}
        </span>
        <span className="text-muted">{state.dartsLeft} darts</span>
        <span className={`rounded-xl px-3 py-1.5 ${state.turn === 1 ? 'bg-rose-500 text-white' : 'bg-card text-muted'}`}>
          {mode === 'vs-ai' ? 'AI' : 'P2'}: {state.scores[1]}
        </span>
      </div>

      <p className="text-center text-xs font-semibold text-amber-200">{state.lastMessage}</p>

      <div className="overflow-hidden rounded-full border-2 border-rose-500/40 shadow-2xl">
        <canvas ref={canvasRef} onClick={handleThrow} className="block cursor-crosshair" aria-label="Darts board" />
      </div>

      <button
        type="button"
        disabled={paused || state.winner !== null || (mode === 'vs-ai' && state.turn !== 0)}
        onClick={handleThrow}
        className="inline-flex items-center gap-2 rounded-2xl bg-rose-500 px-6 py-3 text-sm font-extrabold text-white shadow-lg active:scale-95 disabled:opacity-40"
      >
        <Crosshair className="h-4 w-4" aria-hidden="true" />
        Throw Dart
      </button>
    </div>
  );
}

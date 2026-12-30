import { useEffect, useMemo, useState } from 'react';
import { Dices } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  applyBgMove,
  chooseAiBgMove,
  createBackgammonState,
  getLegalBgMoves,
  getPipCount,
  rollBackgammonDice,
  type BackgammonState,
  type BgMove,
} from './engine';

function isValidSave(s: unknown): s is BackgammonState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<BackgammonState>).points) && (s as Partial<BackgammonState>).points?.length === 24;
}

export default function BackgammonGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<BackgammonState>) {
  const [state, setState] = useState<BackgammonState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createBackgammonState(difficulty, mode)
  );

  const legal = useMemo(() => getLegalBgMoves(state), [state]);
  const lightPips = getPipCount(state, 'light');
  const darkPips = getPipCount(state, 'dark');

  useEffect(() => {
    onScoreChange(lightPips, {
      moves: state.moves,
      progressLabel: `Off ${state.offLight}/15 • Pips ${lightPips}`,
    });
  }, [lightPips, state.moves, state.offLight, onScoreChange]);

  const finish = (next: BackgammonState) => {
    if (!next.winner) return;
    const won = next.winner === 'light';
    onGameEnd({
      outcome: mode === 'pass-and-play' ? 'won' : won ? 'won' : 'lost',
      score: won ? 200 + (next.offLight - next.offDark) * 15 : next.offLight * 10,
      moves: next.moves,
      winnerLabel: won ? 'Light' : 'Dark',
      summary: `Borne off: Light ${next.offLight}/15 vs Dark ${next.offDark}/15`,
    });
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner || state.turn !== 'dark') return;
    const timer = setTimeout(() => {
      if (state.dice.length === 0) {
        const next = rollBackgammonDice(state);
        audio.play('dice');
        setState(next);
        onSaveState(next, { score: lightPips, moves: next.moves });
      } else {
        const m = chooseAiBgMove(state);
        if (!m) return;
        const next = applyBgMove(state, m);
        audio.play('place');
        setState(next);
        onSaveState(next, { score: getPipCount(next, 'light'), moves: next.moves });
        finish(next);
      }
    }, 520);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const isHumanTurn = !state.winner && (mode === 'pass-and-play' || state.turn === 'light');
  const selectedMoves = legal.filter((m) => m.from === state.selectedPoint);

  const handlePointTap = (pt: number | 'bar') => {
    if (!isHumanTurn || paused || state.dice.length === 0) return;
    audio.unlock();
    const moveToHere = selectedMoves.find((m) => m.to === pt);
    if (moveToHere) {
      const next = applyBgMove(state, moveToHere);
      audio.play('place');
      haptics.trigger('light');
      setState(next);
      onSaveState(next, { score: getPipCount(next, 'light'), moves: next.moves });
      finish(next);
      return;
    }
    if (legal.some((m) => m.from === pt)) {
      audio.play('select');
      setState((p) => ({ ...p, selectedPoint: pt }));
    } else {
      setState((p) => ({ ...p, selectedPoint: null }));
    }
  };

  const renderPoint = (idx: number, top: boolean) => {
    const val = state.points[idx];
    const count = Math.abs(val);
    const isLight = val > 0;
    const isSelected = state.selectedPoint === idx;
    const isTarget = selectedMoves.some((m) => m.to === idx);
    const isMovable = legal.some((m) => m.from === idx);
    return (
      <button
        key={idx}
        type="button"
        onClick={() => handlePointTap(idx)}
        aria-label={`Point ${idx + 1}, ${count} ${isLight ? 'Light' : 'Dark'}`}
        className={`relative flex h-28 flex-1 flex-col items-center p-0.5 transition ${
          top ? 'justify-start' : 'justify-end'
        } ${idx % 2 === 0 ? 'bg-[#3f2818]' : 'bg-[#6b4426]'} ${
          isTarget ? 'ring-2 ring-inset ring-accent-cyan' : isSelected ? 'ring-2 ring-inset ring-warning' : ''
        }`}
      >
        <span className="text-[8px] font-bold text-amber-200/50">{idx + 1}</span>
        <div className={`flex flex-col ${top ? 'justify-start' : 'flex-col-reverse justify-start'} -space-y-2`}>
          {Array.from({ length: Math.min(count, 5) }, (_, k) => (
            <div
              key={k}
              className={`h-4 w-4 rounded-full border shadow sm:h-5 sm:w-5 ${
                isLight
                  ? 'border-amber-100 bg-gradient-to-br from-amber-100 to-amber-300'
                  : 'border-slate-400 bg-gradient-to-br from-slate-600 to-slate-950'
              } ${isMovable && k === Math.min(count, 5) - 1 ? 'ring-1 ring-accent-cyan' : ''}`}
            />
          ))}
        </div>
        {count > 5 && <span className="text-[9px] font-black text-warning">×{count}</span>}
      </button>
    );
  };

  const bearOffMove: BgMove | undefined = selectedMoves.find((m) => m.to === 'off');

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-2.5 select-none">
      <div className="flex w-full max-w-xl items-center justify-between text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1 font-bold text-amber-200">
          Light Off: {state.offLight}/15 (Pips {lightPips})
        </span>
        <span className="rounded-lg bg-card px-2.5 py-1 font-bold text-slate-300">
          Dark Off: {state.offDark}/15 (Pips {darkPips})
        </span>
      </div>

      <p className="text-center text-xs font-semibold text-amber-100">{state.lastMessage}</p>

      <div className="flex w-full max-w-xl flex-col gap-2 rounded-2xl border-4 border-amber-900 bg-[#27170c] p-2 shadow-2xl">
        {/* Top half: points 12..23 */}
        <div className="grid grid-cols-12 gap-0.5 overflow-hidden rounded-lg">
          {Array.from({ length: 12 }, (_, i) => renderPoint(12 + i, true))}
        </div>
        {/* Center Bar */}
        <div className="flex items-center justify-between rounded-lg bg-black/40 px-3 py-1.5 text-xs">
          <button
            type="button"
            disabled={!isHumanTurn || (state.turn === 'light' ? state.barLight === 0 : state.barDark === 0)}
            onClick={() => handlePointTap('bar')}
            className="rounded-lg bg-card px-2 py-1 font-bold text-ink disabled:opacity-50"
          >
            Bar L:{state.barLight} D:{state.barDark}
          </button>

          <div className="flex items-center gap-2">
            {state.dice.map((d, i) => (
              <span
                key={i}
                className="flex h-7 w-7 items-center justify-center rounded-md bg-white text-sm font-black text-slate-950 shadow"
              >
                {d}
              </span>
            ))}
            {state.dice.length === 0 && isHumanTurn && (
              <button
                type="button"
                onClick={() => {
                  audio.unlock();
                  audio.play('dice');
                  haptics.trigger('light');
                  const next = rollBackgammonDice(state);
                  setState(next);
                  onSaveState(next, { score: lightPips, moves: next.moves });
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-accent px-3 py-1.5 text-xs font-extrabold text-white shadow active:scale-95"
              >
                <Dices className="h-3.5 w-3.5" aria-hidden="true" />
                Roll Dice
              </button>
            )}
          </div>

          {bearOffMove && (
            <button
              type="button"
              onClick={() => {
                const next = applyBgMove(state, bearOffMove);
                audio.play('score');
                setState(next);
                onSaveState(next, { score: getPipCount(next, 'light'), moves: next.moves });
                finish(next);
              }}
              className="rounded-lg bg-success px-2.5 py-1 text-xs font-extrabold text-slate-950"
            >
              Bear Off
            </button>
          )}
        </div>
        {/* Bottom half: points 11..0 */}
        <div className="grid grid-cols-12 gap-0.5 overflow-hidden rounded-lg">
          {Array.from({ length: 12 }, (_, i) => renderPoint(11 - i, false))}
        </div>
      </div>

      <p className="text-center text-xs text-muted">
        Roll dice, tap a highlighted checker, then tap its destination point (or Bear Off).
      </p>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Crosshair, Shuffle } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  chooseAiShot,
  countSunk,
  createShipBattleState,
  fireShot,
  GRID_N,
  randomizePlayerFleet,
  type ShipBattleState,
} from './engine';

function isValidSave(s: unknown): s is ShipBattleState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<ShipBattleState>).boards);
}

export default function ShipBattleGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<ShipBattleState>) {
  const [state, setState] = useState<ShipBattleState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createShipBattleState(difficulty, mode)
  );

  const enemySunk = countSunk(state.boards[1]);
  const mySunk = countSunk(state.boards[0]);
  const score = enemySunk * 100 + state.boards[1].shots.filter((s) => s === 'hit' || s === 'sunk').length * 15;

  useEffect(() => {
    onScoreChange(score, {
      moves: state.moves,
      progressLabel: `Sunk ${enemySunk}/5 • Lost ${mySunk}/5`,
    });
  }, [score, state.moves, enemySunk, mySunk, onScoreChange]);

  const finish = (next: ShipBattleState) => {
    if (next.winner === null) return;
    const p1Won = next.winner === 0;
    onGameEnd({
      outcome: mode === 'pass-and-play' ? 'won' : p1Won ? 'won' : 'lost',
      score: p1Won ? 500 + Math.max(0, 200 - next.moves * 2) : enemySunk * 80,
      moves: next.moves,
      winnerLabel: mode === 'pass-and-play' ? `Admiral ${next.winner + 1}` : p1Won ? 'You' : 'AI Fleet',
      summary: next.lastMessage,
    });
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner !== null || state.turn !== 1) return;
    const timer = setTimeout(() => {
      const sq = chooseAiShot(state);
      const { next, result } = fireShot(state, sq);
      audio.play(result === 'sunk' ? 'clear' : result === 'hit' ? 'capture' : 'tap');
      setState(next);
      onSaveState(next, { score, moves: next.moves });
      finish(next);
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const attacker: 0 | 1 = mode === 'pass-and-play' ? state.turn : 0;
  const defender: 0 | 1 = attacker === 0 ? 1 : 0;
  const enemyBoard = state.boards[defender];
  const ownBoard = state.boards[attacker];
  const canFire = !paused && state.winner === null && !state.privacyCurtain && (mode === 'pass-and-play' || state.turn === 0);

  const handleFire = (sq: number) => {
    if (!canFire) return;
    audio.unlock();
    const { next, result } = fireShot(state, sq);
    if (result === 'invalid') return;
    audio.play(result === 'sunk' ? 'win' : result === 'hit' ? 'capture' : 'tap');
    haptics.trigger(result === 'miss' ? 'tap' : 'medium');
    setState(next);
    onSaveState(next, { score, moves: next.moves });
    finish(next);
  };

  return (
    <div className="relative flex flex-1 flex-col items-center justify-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-md items-center justify-between text-xs">
        <span className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 font-bold text-accent-cyan">
          <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
          Enemy Sunk: {countSunk(enemyBoard)}/5
        </span>
        {state.moves === 0 && (
          <button
            type="button"
            onClick={() => {
              const next = randomizePlayerFleet(state, attacker);
              audio.play('click');
              setState(next);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 font-bold text-ink"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            Shuffle Fleet
          </button>
        )}
      </div>

      <p className="text-center text-xs font-semibold text-cyan-200">{state.lastMessage}</p>

      {/* Enemy Radar Grid */}
      <div className="w-full max-w-sm">
        <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted">
          Enemy Radar (Tap to fire)
        </p>
        <div
          className="grid aspect-square w-full gap-0.5 rounded-2xl border-2 border-cyan-500/40 bg-[#07202b] p-1.5 shadow-xl"
          style={{ gridTemplateColumns: `repeat(${GRID_N}, minmax(0, 1fr))` }}
        >
          {enemyBoard.shots.map((shot, sq) => (
            <button
              key={sq}
              type="button"
              disabled={!canFire || shot !== 'none'}
              onClick={() => handleFire(sq)}
              aria-label={`Radar cell ${Math.floor(sq / GRID_N) + 1},${(sq % GRID_N) + 1} ${shot}`}
              className={`rounded-[3px] transition ${
                shot === 'sunk'
                  ? 'bg-rose-600 shadow-inner'
                  : shot === 'hit'
                    ? 'bg-orange-500'
                    : shot === 'miss'
                      ? 'bg-slate-600/70'
                      : 'bg-cyan-900/50 hover:bg-cyan-500/35 active:scale-90'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Compact Own Fleet Minimap */}
      <div className="w-full max-w-[180px]">
        <p className="mb-1 text-center text-[10px] font-bold uppercase tracking-wider text-muted">
          Your Fleet (Lost {countSunk(ownBoard)}/5)
        </p>
        <div
          className="grid aspect-square w-full gap-px rounded-xl border border-border bg-secondary p-1"
          style={{ gridTemplateColumns: `repeat(${GRID_N}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: 100 }, (_, sq) => {
            const hasShip = ownBoard.ships.some((s) => s.cells.includes(sq));
            const shot = ownBoard.shots[sq];
            return (
              <div
                key={sq}
                className={`rounded-[2px] ${
                  shot === 'sunk'
                    ? 'bg-rose-600'
                    : shot === 'hit'
                      ? 'bg-orange-500'
                      : shot === 'miss'
                        ? 'bg-slate-500/60'
                        : hasShip
                          ? 'bg-emerald-400/80'
                          : 'bg-slate-900/60'
                }`}
              />
            );
          })}
        </div>
      </div>

      {state.privacyCurtain && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-primary/95 p-4 text-center backdrop-blur-md">
          <p className="text-lg font-black text-ink">Pass to Admiral {state.turn + 1}</p>
          <button
            type="button"
            onClick={() => setState((p) => ({ ...p, privacyCurtain: false }))}
            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-white"
          >
            Show Radar
          </button>
        </div>
      )}
    </div>
  );
}

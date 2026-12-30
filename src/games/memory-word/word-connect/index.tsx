import { useEffect, useState } from 'react';
import { Lightbulb, Shuffle, X } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  createWordConnectState,
  currentWord,
  revealWordHint,
  shuffleWheel,
  submitConnectedWord,
  type WordConnectState,
} from './engine';

function isValidSave(s: unknown): s is WordConnectState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<WordConnectState>).letters) && Array.isArray((s as Partial<WordConnectState>).targets);
}

export default function WordConnectGame({
  level,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<WordConnectState>) {
  const [state, setState] = useState<WordConnectState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createWordConnectState(level)
  );

  const word = currentWord(state);

  useEffect(() => {
    onScoreChange(state.score, {
      moves: state.moves,
      level: state.level,
      progressLabel: `${state.foundTargets.length}/${state.targets.length} words`,
    });
  }, [state.score, state.moves, state.level, state.foundTargets.length, state.targets.length, onScoreChange]);

  const handleSubmit = () => {
    if (paused || state.won) return;
    audio.unlock();
    const { next, outcome } = submitConnectedWord(state);
    audio.play(next.won ? 'win' : outcome === 'target' || outcome === 'bonus' ? 'score' : 'invalid');
    haptics.trigger(next.won ? 'win' : outcome === 'invalid' ? 'error' : 'light');
    setState(next);
    onSaveState(next, { score: next.score, moves: next.moves, level: next.level });
    if (next.won) {
      onGameEnd({
        outcome: 'won',
        score: next.score,
        moves: next.moves,
        level: next.level,
        unlockedNextLevel: true,
        summary: `Solved all ${next.targets.length} words + ${next.foundBonus.length} bonus!`,
      });
    }
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-3 p-3 select-none">
      {/* Target Word Slots */}
      <div className="flex w-full max-w-md flex-wrap items-center justify-center gap-2 rounded-2xl border border-border bg-secondary/70 p-3">
        {state.targets.map((target) => {
          const solved = state.foundTargets.includes(target);
          return (
            <div key={target} className="flex gap-1">
              {target.split('').map((ch, idx) => {
                const hinted = state.revealedHints.includes(`${target}:${idx}`);
                return (
                  <div
                    key={idx}
                    className={`flex h-9 w-8 items-center justify-center rounded-lg border text-sm font-black transition ${
                      solved
                        ? 'border-success bg-success/25 text-success'
                        : hinted
                          ? 'border-warning bg-warning/15 text-warning'
                          : 'border-border bg-card text-transparent'
                    }`}
                  >
                    {solved || hinted ? ch : '·'}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Message & Active Word Preview */}
      <div className="flex flex-col items-center gap-1.5">
        <p className="text-center text-xs font-semibold text-muted">{state.message}</p>
        <div className="flex h-12 min-w-[160px] items-center justify-center rounded-2xl border border-accent-cyan/40 bg-card px-4 text-2xl font-black tracking-[0.2em] text-accent-cyan shadow">
          {word || '—'}
        </div>
      </div>

      {/* Circular Letter Wheel */}
      <div className="relative h-56 w-56 rounded-full border-2 border-accent/40 bg-secondary/80 shadow-2xl">
        {state.letters.map((ch, idx) => {
          const angle = (idx / state.letters.length) * Math.PI * 2 - Math.PI / 2;
          const x = 50 + Math.cos(angle) * 35;
          const y = 50 + Math.sin(angle) * 35;
          const picked = state.selectedIndices.includes(idx);
          return (
            <button
              key={`${ch}-${idx}`}
              type="button"
              disabled={paused || state.won}
              onClick={() => {
                audio.unlock();
                if (picked) {
                  // Tap last picked to remove
                  if (state.selectedIndices[state.selectedIndices.length - 1] === idx) {
                    setState((p) => ({ ...p, selectedIndices: p.selectedIndices.slice(0, -1) }));
                  }
                  return;
                }
                audio.play('tap');
                setState((p) => ({ ...p, selectedIndices: [...p.selectedIndices, idx] }));
              }}
              style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(-50%, -50%)' }}
              aria-label={`Letter ${ch}`}
              className={`absolute flex h-14 w-14 items-center justify-center rounded-full border-2 text-2xl font-black shadow-lg transition active:scale-90 ${
                picked
                  ? 'border-white bg-accent text-white scale-110 shadow-[0_0_18px_rgba(118,87,255,0.65)]'
                  : 'border-border bg-card text-ink hover:border-accent-cyan'
              }`}
            >
              {ch}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => { audio.play('click'); setState(shuffleWheel(state)); }}
          aria-label="Shuffle wheel"
          className="absolute left-1/2 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-elevated text-muted hover:text-ink"
        >
          <Shuffle className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Actions */}
      <div className="flex w-full max-w-sm items-center justify-center gap-2 pb-1">
        <button
          type="button"
          onClick={() => setState((p) => ({ ...p, selectedIndices: [] }))}
          className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
          Clear
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          className="flex-1 rounded-xl bg-accent-cyan py-2.5 text-sm font-black text-slate-950 shadow active:scale-95"
        >
          Submit Word
        </button>
        <button
          type="button"
          onClick={() => {
            audio.play('hint');
            setState((p) => revealWordHint(p));
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-warning/40 bg-warning/15 px-3 py-2.5 text-xs font-bold text-warning"
        >
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          Hint
        </button>
      </div>
    </div>
  );
}

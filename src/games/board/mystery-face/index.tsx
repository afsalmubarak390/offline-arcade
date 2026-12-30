import { useEffect, useState } from 'react';
import { HelpCircle, SearchCheck } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  askQuestion,
  CHARACTERS,
  chooseAiQuestionOrGuess,
  createMysteryFaceState,
  QUESTIONS,
  submitGuess,
  type MysteryFaceState,
} from './engine';

function isValidSave(s: unknown): s is MysteryFaceState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<MysteryFaceState>).secrets);
}

export default function MysteryFaceGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<MysteryFaceState>) {
  const [state, setState] = useState<MysteryFaceState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createMysteryFaceState(difficulty, mode)
  );

  const p = mode === 'pass-and-play' ? state.turn : 0;
  const eliminatedSet = new Set(state.eliminated[p]);
  const suspectsLeft = CHARACTERS.length - eliminatedSet.size;

  useEffect(() => {
    onScoreChange(CHARACTERS.length - suspectsLeft, {
      moves: state.moves,
      progressLabel: `${suspectsLeft} suspects left`,
    });
  }, [suspectsLeft, state.moves, onScoreChange]);

  const finish = (next: MysteryFaceState) => {
    if (next.winner === null) return;
    const won = next.winner === 0;
    onGameEnd({
      outcome: mode === 'pass-and-play' ? 'won' : won ? 'won' : 'lost',
      score: won ? Math.max(100, 400 - next.moves * 25) : 0,
      moves: next.moves,
      winnerLabel: mode === 'pass-and-play' ? `Player ${next.winner + 1}` : won ? 'You' : 'AI',
      summary: next.lastAnswer,
    });
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner !== null || state.turn !== 1) return;
    const timer = setTimeout(() => {
      const action = chooseAiQuestionOrGuess(state);
      const next = action.type === 'ask' ? askQuestion(state, action.qId) : submitGuess(state, action.id);
      audio.play(action.type === 'guess' ? 'win' : 'click');
      setState(next);
      onSaveState(next, { moves: next.moves });
      finish(next);
    }, 620);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const canAct = !paused && state.winner === null && (mode === 'pass-and-play' || state.turn === 0);

  return (
    <div className="flex flex-1 flex-col items-center gap-3 p-3 select-none">
      <div className="flex w-full max-w-lg items-center justify-between gap-2 text-xs">
        <span className="rounded-lg bg-card px-2.5 py-1.5 font-bold text-accent-cyan">
          Suspects: {suspectsLeft}/{CHARACTERS.length}
        </span>
        <button
          type="button"
          disabled={!canAct}
          onClick={() => setState((prev) => ({ ...prev, guessMode: !prev.guessMode }))}
          aria-pressed={state.guessMode}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-extrabold transition ${
            state.guessMode ? 'bg-warning text-slate-950' : 'border border-border bg-card text-ink'
          }`}
        >
          <SearchCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {state.guessMode ? 'Tap a Face to Guess!' : 'Make Final Guess'}
        </button>
      </div>

      <p className="w-full max-w-lg rounded-xl bg-secondary/80 px-3 py-2 text-center text-xs font-semibold text-amber-200">
        {state.lastAnswer}
      </p>

      {/* 24 Character Grid */}
      <div className="grid w-full max-w-lg grid-cols-4 gap-1.5 sm:grid-cols-6">
        {CHARACTERS.map((ch) => {
          const isOut = eliminatedSet.has(ch.id);
          return (
            <button
              key={ch.id}
              type="button"
              disabled={!canAct}
              onClick={() => {
                if (state.guessMode) {
                  audio.unlock();
                  const next = submitGuess(state, ch.id);
                  audio.play(next.winner === state.turn ? 'win' : 'lose');
                  haptics.trigger('medium');
                  setState(next);
                  onSaveState(next, { moves: next.moves });
                  finish(next);
                } else {
                  setState((prev) => {
                    const list = prev.eliminated[p];
                    const nextList = list.includes(ch.id)
                      ? list.filter((id) => id !== ch.id)
                      : [...list, ch.id];
                    const eliminated: [number[], number[]] = [prev.eliminated[0], prev.eliminated[1]];
                    eliminated[p] = nextList;
                    return { ...prev, eliminated };
                  });
                }
              }}
              aria-label={`${ch.name}${isOut ? ' eliminated' : ''}`}
              className={`flex flex-col items-center rounded-xl border p-1.5 text-center transition ${
                isOut
                  ? 'border-border/30 bg-secondary/30 opacity-30 grayscale'
                  : state.guessMode
                    ? 'border-warning bg-warning/15 hover:scale-105'
                    : 'border-border bg-card hover:bg-elevated'
              }`}
            >
              <div
                className="flex h-10 w-10 items-center justify-center rounded-full text-2xl shadow"
                style={{ backgroundColor: `${ch.color}44`, border: `2px solid ${ch.color}` }}
              >
                {ch.emoji}
              </div>
              <span className="mt-1 text-[11px] font-bold text-ink">{ch.name}</span>
              <span className="text-[9px] leading-tight text-muted">
                {ch.glasses ? '👓' : ''}{ch.hat ? '🎩' : ''}{ch.beard ? '🧔' : ''}{ch.smile ? '😊' : '😐'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Trait Question Pills */}
      <div className="flex w-full max-w-lg flex-wrap items-center justify-center gap-1.5 pt-1">
        {QUESTIONS.map((q) => (
          <button
            key={q.id}
            type="button"
            disabled={!canAct || state.guessMode}
            onClick={() => {
              audio.unlock();
              audio.play('select');
              const next = askQuestion(state, q.id);
              setState(next);
              onSaveState(next, { moves: next.moves });
            }}
            className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-accent disabled:opacity-40"
          >
            <HelpCircle className="h-3 w-3 text-accent" aria-hidden="true" />
            {q.label}
          </button>
        ))}
      </div>
    </div>
  );
}

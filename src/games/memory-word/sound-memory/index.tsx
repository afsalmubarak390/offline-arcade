import { useCallback, useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import type { GameProps } from '@/core/types';
import { useKeyboard } from '@/shared/useKeyboard';
import {
  ALL_PADS,
  appendNextStep,
  createSoundMemoryState,
  pressPad,
  type SoundMemoryState,
} from './engine';

export default function SoundMemoryGame({
  difficulty,
  paused,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
}: GameProps<SoundMemoryState>) {
  const [state, setState] = useState<SoundMemoryState>(() => createSoundMemoryState(difficulty));
  const [activePad, setActivePad] = useState<number | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => clearTimers, []);

  useEffect(() => {
    onScoreChange(state.round, {
      progressLabel: state.phase === 'showing' ? 'Watch sequence…' : state.phase === 'input' ? 'Your turn!' : 'Ready',
    });
  }, [state.round, state.phase, onScoreChange]);

  const playSequence = useCallback(
    (seq: number[], stepMs: number) => {
      clearTimers();
      seq.forEach((padId, idx) => {
        const startAt = 320 + idx * (stepMs + 140);
        const t1 = setTimeout(() => {
          setActivePad(padId);
          audio.playTone(ALL_PADS[padId].freqHz, Math.min(0.32, stepMs / 1000), 'sine', 0.25);
        }, startAt);
        const t2 = setTimeout(() => {
          setActivePad(null);
        }, startAt + stepMs);
        timersRef.current.push(t1, t2);
      });
      const doneAt = 320 + seq.length * (stepMs + 140) + 60;
      const tDone = setTimeout(() => {
        setState((prev) => (prev.phase === 'showing' ? { ...prev, phase: 'input' } : prev));
      }, doneAt);
      timersRef.current.push(tDone);
    },
    [audio]
  );

  const startGame = () => {
    audio.unlock();
    const next = appendNextStep(createSoundMemoryState(difficulty));
    setState(next);
    playSequence(next.sequence, next.stepMs);
  };

  const handlePad = useCallback(
    (padId: number) => {
      if (paused || state.phase !== 'input') return;
      audio.unlock();
      setActivePad(padId);
      audio.playTone(ALL_PADS[padId].freqHz, 0.22, 'sine', 0.25);
      haptics.trigger('tap');
      const off = setTimeout(() => setActivePad(null), 190);
      timersRef.current.push(off);

      const { next, result } = pressPad(state, padId);
      setState(next);

      if (result === 'wrong') {
        clearTimers();
        audio.play('lose');
        haptics.trigger('heavy');
        onGameEnd({
          outcome: 'gameover',
          score: next.round,
          summary: `Reached round ${next.round} (${next.score} pts)!`,
        });
      } else if (result === 'round-clear') {
        audio.play('score');
        const nextRound = appendNextStep(next);
        const nextT = setTimeout(() => {
          setState(nextRound);
          playSequence(nextRound.sequence, nextRound.stepMs);
        }, 550);
        timersRef.current.push(nextT);
      }
    },
    [paused, state, audio, haptics, onGameEnd, playSequence]
  );

  useKeyboard(
    (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= state.padCount) handlePad(n - 1);
    },
    { paused }
  );

  const pads = ALL_PADS.slice(0, state.padCount);

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 p-4 select-none">
      <div className="flex items-center gap-3 text-xs font-bold">
        <span className="rounded-lg bg-card px-3 py-1.5 text-accent-cyan">Round: {state.round}</span>
        <span className="rounded-lg bg-card px-3 py-1.5 text-ink">
          {state.phase === 'idle'
            ? 'Press Start'
            : state.phase === 'showing'
              ? 'Watch & Listen'
              : state.phase === 'input'
                ? `Tap ${state.inputIndex + 1}/${state.sequence.length}`
                : 'Missed!'}
        </span>
      </div>

      <div className={`grid w-full max-w-xs gap-3 ${state.padCount === 6 ? 'grid-cols-2' : 'grid-cols-2'}`}>
        {pads.map((pad, idx) => {
          const lit = activePad === pad.id;
          return (
            <button
              key={pad.id}
              type="button"
              disabled={state.phase !== 'input' || paused}
              onClick={() => handlePad(pad.id)}
              aria-label={`Pad ${idx + 1} ${pad.label}`}
              className={`flex h-28 flex-col items-center justify-center gap-1 rounded-3xl border-2 text-3xl font-black text-white transition-all duration-150 sm:h-32 ${
                lit ? 'scale-105 border-white brightness-125' : 'border-white/20 opacity-85'
              }`}
              style={{
                backgroundColor: pad.color,
                boxShadow: lit ? `0 0 36px ${pad.glow}` : '0 8px 18px rgba(0,0,0,0.35)',
              }}
            >
              <span>{pad.symbol}</span>
              <span className="text-[11px] font-bold opacity-80">{idx + 1}</span>
            </button>
          );
        })}
      </div>

      {state.phase === 'idle' && (
        <button
          type="button"
          onClick={startGame}
          className="inline-flex items-center gap-2 rounded-2xl bg-accent px-6 py-3 text-sm font-extrabold text-white shadow-lg active:scale-95"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          Start Sequence
        </button>
      )}

      <p className="text-center text-xs text-muted">Works muted too — follow glowing symbols or keys 1–{state.padCount}</p>
    </div>
  );
}

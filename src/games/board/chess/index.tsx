import { useEffect, useMemo, useState } from 'react';
import { Undo2 } from 'lucide-react';
import type { GameProps } from '@/core/types';
import {
  applyChessMove,
  chooseAiChessMove,
  createChessState,
  findKing,
  getLegalMoves,
  getMaterialScore,
  inCheck,
  PIECE_GLYPH,
  type ChessMove,
  type ChessState,
} from './engine';

function isValidSave(s: unknown): s is ChessState {
  if (!s || typeof s !== 'object') return false;
  return Array.isArray((s as Partial<ChessState>).board) && (s as Partial<ChessState>).board?.length === 64;
}

export default function ChessGame({
  difficulty,
  mode,
  paused,
  initialSaveState,
  audio,
  haptics,
  onScoreChange,
  onGameEnd,
  onSaveState,
}: GameProps<ChessState>) {
  const [state, setState] = useState<ChessState>(() =>
    isValidSave(initialSaveState?.state)
      ? initialSaveState.state
      : createChessState(difficulty, mode)
  );
  const [selectedSq, setSelectedSq] = useState<number | null>(null);

  const legalMoves = useMemo(() => getLegalMoves(state), [state]);
  const selectedMoves = useMemo(
    () => (selectedSq === null ? [] : legalMoves.filter((m) => m.from === selectedSq)),
    [legalMoves, selectedSq]
  );
  const targetMap = useMemo(() => new Map<number, ChessMove>(selectedMoves.map((m) => [m.to, m])), [selectedMoves]);
  const checkKingSq = useMemo(
    () => (inCheck(state.board, state.turn) ? findKing(state.board, state.turn) : -1),
    [state.board, state.turn]
  );

  const whiteMat = getMaterialScore(state.board, 'w');
  const blackMat = getMaterialScore(state.board, 'b');

  useEffect(() => {
    onScoreChange(whiteMat - blackMat, {
      moves: state.moveCount,
      progressLabel:
        state.status === 'checkmate'
          ? 'Checkmate'
          : state.status === 'check'
            ? 'Check!'
            : state.turn === 'w'
              ? 'White to move'
              : 'Black to move',
    });
  }, [whiteMat, blackMat, state.moveCount, state.status, state.turn, onScoreChange]);

  const finishIfNeeded = (next: ChessState) => {
    if (!next.winner) return;
    if (next.winner === 'draw') {
      onGameEnd({ outcome: 'draw', score: whiteMat, moves: next.moveCount, winnerLabel: 'Draw!', summary: next.status === 'stalemate' ? 'Stalemate!' : '50-move draw.' });
    } else {
      const whiteWon = next.winner === 'w';
      onGameEnd({
        outcome: mode === 'pass-and-play' ? 'won' : whiteWon ? 'won' : 'lost',
        score: whiteWon ? 200 + Math.max(0, whiteMat - blackMat) * 15 : whiteMat,
        moves: next.moveCount,
        winnerLabel: whiteWon ? 'White' : 'Black',
        summary: `Checkmate in ${Math.ceil(next.moveCount / 2)} moves!`,
      });
    }
  };

  useEffect(() => {
    if (paused || mode === 'pass-and-play' || state.winner || state.turn !== 'b') return;
    const timer = setTimeout(() => {
      const move = chooseAiChessMove(state);
      if (!move) return;
      const next = applyChessMove(state, move);
      audio.play(move.capture ? 'capture' : 'move');
      setState(next);
      onSaveState(next, { score: whiteMat - blackMat, moves: next.moveCount });
      finishIfNeeded(next);
    }, 320);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, paused, mode]);

  const handleSquare = (sq: number) => {
    if (paused || state.winner) return;
    if (mode === 'vs-ai' && state.turn !== 'w') return;
    audio.unlock();

    const move = targetMap.get(sq);
    if (move) {
      const next = applyChessMove(state, move);
      audio.play(move.capture ? 'capture' : 'place');
      haptics.trigger(move.capture ? 'medium' : 'light');
      setSelectedSq(null);
      setState(next);
      onSaveState(next, { score: getMaterialScore(next.board, 'w') - getMaterialScore(next.board, 'b'), moves: next.moveCount });
      finishIfNeeded(next);
      return;
    }

    const piece = state.board[sq];
    if (piece && piece.color === state.turn) {
      audio.play('select');
      setSelectedSq(sq === selectedSq ? null : sq);
    } else {
      setSelectedSq(null);
    }
  };

  const handleUndo = () => {
    if (state.history.length === 0 || paused) return;
    // In vs-ai, undo 2 plies if possible so it returns to White's turn
    const steps = mode === 'vs-ai' && state.history.length >= 2 && state.turn === 'w' ? 2 : 1;
    const idx = state.history.length - steps;
    const snap = state.history[idx];
    const next: ChessState = {
      ...state,
      ...snap,
      status: inCheck(snap.board, snap.turn) ? 'check' : 'playing',
      winner: null,
      history: state.history.slice(0, idx),
    };
    setSelectedSq(null);
    setState(next);
    onSaveState(next, { moves: next.moveCount });
    audio.play('click');
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-2.5 select-none">
      <div className="flex w-full max-w-md items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-card px-2.5 py-1 font-bold text-ink">
            {state.status === 'check' ? '⚠ CHECK!' : state.turn === 'w' ? 'White Turn' : mode === 'vs-ai' ? 'AI Thinking…' : 'Black Turn'}
          </span>
          <span className="text-muted">Mat: {whiteMat - blackMat > 0 ? `+${whiteMat - blackMat}` : whiteMat - blackMat}</span>
        </div>
        <button
          type="button"
          disabled={state.history.length === 0 || paused}
          onClick={handleUndo}
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 font-bold text-ink disabled:opacity-40"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          Undo
        </button>
      </div>

      {/* Captured by White */}
      <div className="flex h-5 w-full max-w-md items-center gap-0.5 text-sm text-slate-300">
        {state.capturedByWhite.map((t, i) => (
          <span key={i}>{PIECE_GLYPH[`b${t}`]}</span>
        ))}
      </div>

      <div className="grid aspect-square w-full max-w-md grid-cols-8 overflow-hidden rounded-xl border-2 border-accent/60 shadow-2xl">
        {state.board.map((piece, sq) => {
          const r = Math.floor(sq / 8);
          const c = sq % 8;
          const isLight = (r + c) % 2 === 0;
          const isSelected = selectedSq === sq;
          const isTarget = targetMap.has(sq);
          const isLast = state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq);
          const isKingCheck = sq === checkKingSq;
          return (
            <button
              key={sq}
              type="button"
              onClick={() => handleSquare(sq)}
              aria-label={`Square ${String.fromCharCode(97 + c)}${8 - r}${piece ? ` ${piece.color === 'w' ? 'White' : 'Black'} ${piece.type}` : ''}`}
              className={`relative flex items-center justify-center text-3xl leading-none transition sm:text-4xl ${
                isKingCheck
                  ? 'bg-rose-600/80'
                  : isSelected
                    ? 'bg-accent/70'
                    : isLast
                      ? isLight
                        ? 'bg-amber-200/75'
                        : 'bg-amber-600/60'
                      : isLight
                        ? 'bg-[#cfd4e3]'
                        : 'bg-[#4f5872]'
              }`}
            >
              {piece && (
                <span
                  className={
                    piece.color === 'w'
                      ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]'
                      : 'text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.35)]'
                  }
                >
                  {PIECE_GLYPH[`${piece.color}${piece.type}`]}
                </span>
              )}
              {isTarget && (
                <span
                  className={`pointer-events-none absolute rounded-full ${
                    piece
                      ? 'inset-1 border-4 border-accent-cyan/90'
                      : 'h-3.5 w-3.5 bg-accent-cyan/80'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Captured by Black */}
      <div className="flex h-5 w-full max-w-md items-center gap-0.5 text-sm text-white/80">
        {state.capturedByBlack.map((t, i) => (
          <span key={i}>{PIECE_GLYPH[`w${t}`]}</span>
        ))}
      </div>
    </div>
  );
}

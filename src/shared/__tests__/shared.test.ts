import { describe, expect, it } from 'vitest';
import { getDifficultyProfile, selectRankedMove } from '../ai/difficulty';
import { findBestMove } from '../ai/minimax';
import { bfsPath, cloneGrid, createGrid, floodFill, inBounds, rotateMatrix90 } from '../grid';
import { createPrng, dailySeed, hashString } from '../prng';

describe('shared primitives', () => {
  it('produces deterministic sequences with Mulberry32 PRNG', () => {
    const a = createPrng(42);
    const b = createPrng(42);
    expect([a.next(), a.next(), a.nextInt(1, 6)]).toEqual([b.next(), b.next(), b.nextInt(1, 6)]);

    const list = [1, 2, 3, 4, 5, 6, 7];
    expect(a.shuffle(list)).toEqual(b.shuffle(list));
    expect(hashString('offline')).toBe(hashString('offline'));
    expect(dailySeed('word-guess', new Date(2026, 4, 15))).toBe(
      dailySeed('word-guess', new Date(2026, 4, 15))
    );
  });

  it('supports grid creation, BFS pathfinding, floodFill, and matrix rotation', () => {
    const grid = createGrid(4, 4, (r, c) => (r === 1 && c < 3 ? 1 : 0));
    const cloned = cloneGrid(grid);
    cloned[0][0] = 9;
    expect(grid[0][0]).toBe(0);
    expect(inBounds(4, 4, 3, 3)).toBe(true);
    expect(inBounds(4, 4, 4, 0)).toBe(false);

    const path = bfsPath(grid, { row: 0, col: 0 }, { row: 2, col: 0 }, (cell) => cell === 0);
    expect(path).not.toBeNull();
    expect(path![0]).toEqual({ row: 0, col: 0 });
    expect(path![path!.length - 1]).toEqual({ row: 2, col: 0 });
    // Must route around wall at col 0..2 on row 1 through col 3
    expect(path!.some((p) => p.row === 1 && p.col === 3)).toBe(true);

    const region = floodFill(
      [
        [1, 1, 0],
        [1, 0, 0],
        [0, 0, 1],
      ],
      { row: 0, col: 0 },
      (cell) => cell === 1
    );
    expect(region).toHaveLength(3);

    const rotated = rotateMatrix90(
      [
        [1, 2],
        [3, 4],
      ],
      true
    );
    expect(rotated).toEqual([
      [3, 1],
      [4, 2],
    ]);
  });

  it('solves Tic Tac Toe win/block accurately with alpha-beta minimax', () => {
    type Cell = 'X' | 'O' | '';
    type TTTState = { board: Cell[]; turn: 'X' | 'O' };
    const LINES = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    const winner = (b: Cell[]): Cell => {
      for (const [a, c, d] of LINES) {
        if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
      }
      return '';
    };

    // X can win immediately by playing index 2
    const winState: TTTState = {
      board: ['X', 'X', '', 'O', 'O', '', '', '', ''],
      turn: 'X',
    };
    const res = findBestMove<TTTState, number>({
      state: winState,
      maxDepth: 5,
      timeBudgetMs: 200,
      maximizing: true,
      isMaximizingPlayer: (s) => s.turn === 'X',
      getMoves: (s) => s.board.map((v, i) => (v === '' ? i : -1)).filter((i) => i >= 0),
      applyMove: (s, move) => {
        const next = [...s.board];
        next[move] = s.turn;
        return { board: next, turn: s.turn === 'X' ? 'O' : 'X' };
      },
      isTerminal: (s) => winner(s.board) !== '' || s.board.every((c) => c !== ''),
      evaluate: (s, depthRem) => {
        const w = winner(s.board);
        if (w === 'X') return 10 + depthRem;
        if (w === 'O') return -10 - depthRem;
        return 0;
      },
    });
    expect(res.move).toBe(2);
    expect(res.score).toBeGreaterThan(10);
  });

  it('selects ranked moves according to AI difficulty profile', () => {
    expect(getDifficultyProfile('hard').mistakeChance).toBe(0);
    expect(selectRankedMove(['best', 'mid', 'bad'], 'hard')).toBe('best');
    expect(selectRankedMove(['best', 'mid', 'bad'], 'easy', () => 0.99)).toBe('best');
    expect(selectRankedMove(['best', 'mid', 'bad'], 'easy', () => 0.01)).toBe('best');
    expect(selectRankedMove([], 'medium')).toBeNull();
  });

  it('never swaps a proven draw for a pruned losing trap when rng is supplied', () => {
    type Node = { id: string; score?: number; children?: Node[] };
    const makeTree = (trapScore: number): Node => ({
      id: 'root',
      children: [
        // Move A: proven draw against all replies
        {
          id: 'A',
          children: [
            { id: 'A1', score: 0 },
            { id: 'A2', score: 0 },
          ],
        },
        // Move B: first reply looks like 0 (triggers alpha-beta cutoff), second reply is a trap
        {
          id: 'B',
          children: [
            { id: 'B1', score: 0 },
            { id: 'B2', score: trapScore },
          ],
        },
      ],
    });

    // Maximizing player: Move B has a -1000 trap
    for (const rngVal of [0, 0.999]) {
      const resMax = findBestMove<Node, string>({
        state: makeTree(-1000),
        maxDepth: 2,
        maximizing: true,
        rng: () => rngVal,
        getMoves: (s) => (s.children ? s.children.map((c) => c.id) : []),
        applyMove: (s, moveId) => s.children!.find((c) => c.id === moveId)!,
        isTerminal: (s) => !s.children || s.children.length === 0,
        evaluate: (s) => s.score ?? 0,
      });
      expect(resMax.move).toBe('A');
      expect(resMax.score).toBe(0);
    }

    // Minimizing player: Move B has a +1000 trap
    for (const rngVal of [0, 0.999]) {
      const resMin = findBestMove<Node, string>({
        state: makeTree(1000),
        maxDepth: 2,
        maximizing: false,
        rng: () => rngVal,
        getMoves: (s) => (s.children ? s.children.map((c) => c.id) : []),
        applyMove: (s, moveId) => s.children!.find((c) => c.id === moveId)!,
        isTerminal: (s) => !s.children || s.children.length === 0,
        evaluate: (s) => s.score ?? 0,
      });
      expect(resMin.move).toBe('A');
      expect(resMin.score).toBe(0);
    }
  });
});

import { describe, expect, it } from 'vitest';
import { countSolutions, createBoard, evaluateClue, isSolved } from './logic';
import { curatedPuzzles, makePuzzle } from './puzzles';

describe('zebra logic rules', () => {
  it('marks clues neutral, matched, and contradicted from player work', () => {
    const puzzle = curatedPuzzles[0];
    const board = createBoard(puzzle);
    const clue = puzzle.clues.find((item) => item.type === 'at-position');
    if (!clue || clue.type !== 'at-position') throw new Error('Expected the generated puzzle to contain a position clue.');
    expect(evaluateClue(clue, board)).toBe('neutral');
    board.assignments[clue.entity.categoryId][clue.position] = clue.entity.value;
    expect(evaluateClue(clue, board)).toBe('matched');
    board.assignments[clue.entity.categoryId][clue.position] = puzzle.categories[0].values.find((value) => value !== clue.entity.value)!;
    board.assignments[clue.entity.categoryId][(clue.position + 1) % puzzle.positions] = clue.entity.value;
    expect(evaluateClue(clue, board)).toBe('contradicted');
  });

  it('ships curated puzzles and generated samples with one solution', () => {
    expect(curatedPuzzles).toHaveLength(20);
    curatedPuzzles.forEach((puzzle) => expect(countSolutions(puzzle)).toBe(1));
    expect(countSolutions(makePuzzle('hard', 3, 9999, true))).toBe(1);
    expect(countSolutions(makePuzzle('very-hard', 3, 9999, true))).toBe(1);
  });

  it('uses progressively broader boards and ordinary single-fact clues', () => {
    const expectations = {
      'very-easy': { positions: 4, categories: 4, clues: 14 },
      easy: { positions: 4, categories: 4, clues: 10 },
      medium: { positions: 5, categories: 5, clues: 16 },
      hard: { positions: 5, categories: 6, clues: 19 },
      'very-hard': { positions: 5, categories: 6, clues: 20 },
    } as const;
    Object.entries(expectations).forEach(([difficulty, expected]) => {
      const puzzles = curatedPuzzles.filter((puzzle) => puzzle.difficulty === difficulty);
      expect(puzzles).toHaveLength(4);
      expect(puzzles.every((puzzle) => puzzle.positions === expected.positions)).toBe(true);
      expect(puzzles.every((puzzle) => puzzle.categories.length === expected.categories)).toBe(true);
      expect(puzzles.every((puzzle) => puzzle.clues.length === expected.clues)).toBe(true);
      expect(puzzles.every((puzzle) => puzzle.clues.every((clue) => !clue.text.includes(';')))).toBe(true);
    });
    const hard = curatedPuzzles.filter((puzzle) => puzzle.difficulty === 'hard');
    const veryHard = curatedPuzzles.filter((puzzle) => puzzle.difficulty === 'very-hard');
    expect(hard.every((puzzle) => puzzle.clues.every((clue) => clue.type !== 'at-position'))).toBe(true);
    expect(veryHard.every((puzzle) => puzzle.clues.some((clue) => clue.type === 'between'))).toBe(true);
  });

  it('only considers a complete canonical board solved', () => {
    const puzzle = curatedPuzzles[4];
    const board = createBoard(puzzle);
    expect(isSolved(puzzle, board)).toBe(false);
    puzzle.categories.forEach((category) => { board.assignments[category.id] = [...puzzle.solution[category.id]]; });
    expect(isSolved(puzzle, board)).toBe(true);
  });
});

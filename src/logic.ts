import type { AtomicClue, Clue, ClueStatus, PlayerBoardState, PuzzleDefinition } from './types';

export const exclusionKey = (categoryId: string, position: number, value: string) =>
  `${categoryId}:${position}:${value}`;

export function createBoard(puzzle: PuzzleDefinition): PlayerBoardState {
  return {
    assignments: Object.fromEntries(puzzle.categories.map((category) => [category.id, Array(puzzle.positions).fill(null)])),
    exclusions: {},
  };
}

export function entityPosition(board: PlayerBoardState, entity: { categoryId: string; value: string }): number | undefined {
  const values = board.assignments[entity.categoryId] ?? [];
  const position = values.indexOf(entity.value);
  return position === -1 ? undefined : position;
}

export function evaluateClue(clue: Clue, board: PlayerBoardState): ClueStatus {
  const left = 'left' in clue ? entityPosition(board, clue.left) : undefined;
  const right = 'right' in clue ? entityPosition(board, clue.right) : undefined;

  switch (clue.type) {
    case 'at-position': {
      const actual = entityPosition(board, clue.entity);
      return actual === undefined ? 'neutral' : actual === clue.position ? 'matched' : 'contradicted';
    }
    case 'at-end': {
      const actual = entityPosition(board, clue.entity);
      return actual === undefined ? 'neutral' : actual === 0 || actual === board.assignments[clue.entity.categoryId].length - 1 ? 'matched' : 'contradicted';
    }
    case 'same-position':
      return left === undefined || right === undefined ? 'neutral' : left === right ? 'matched' : 'contradicted';
    case 'adjacent':
      return left === undefined || right === undefined ? 'neutral' : Math.abs(left - right) === 1 ? 'matched' : 'contradicted';
    case 'immediately-before':
      return left === undefined || right === undefined ? 'neutral' : left + 1 === right ? 'matched' : 'contradicted';
    case 'before':
      return left === undefined || right === undefined ? 'neutral' : left < right ? 'matched' : 'contradicted';
    case 'between': {
      const middle = entityPosition(board, clue.middle);
      return left === undefined || middle === undefined || right === undefined
        ? 'neutral'
        : left < middle && middle < right ? 'matched' : 'contradicted';
    }
  }
}

export function isComplete(puzzle: PuzzleDefinition, board: PlayerBoardState): boolean {
  return puzzle.categories.every((category) => board.assignments[category.id].every(Boolean));
}

export function isSolved(puzzle: PuzzleDefinition, board: PlayerBoardState): boolean {
  return isComplete(puzzle, board) && puzzle.categories.every((category) =>
    board.assignments[category.id].every((value, position) => value === puzzle.solution[category.id][position]),
  );
}

function permutations<T>(values: T[]): T[][] {
  if (values.length < 2) return [values];
  return values.flatMap((value, index) => permutations([...values.slice(0, index), ...values.slice(index + 1)])
    .map((tail) => [value, ...tail]));
}

/** Counts up to max solutions for the puzzle's ordinary, single-fact clues. */
export function countSolutions(puzzle: PuzzleDefinition, max = 2): number {
  const constraints: AtomicClue[] = puzzle.clues;
  const clueCategories = (clue: AtomicClue): string[] => {
    if (clue.type === 'at-position' || clue.type === 'at-end') return [clue.entity.categoryId];
    if (clue.type === 'between') return [clue.left.categoryId, clue.middle.categoryId, clue.right.categoryId];
    return [clue.left.categoryId, clue.right.categoryId];
  };
  const candidates = new Map(puzzle.categories.map((category) => {
    const unary = constraints.filter((clue): clue is Extract<AtomicClue, { type: 'at-position' }> =>
      clue.type === 'at-position' && clue.entity.categoryId === category.id,
    );
    const endClues = constraints.filter((clue): clue is Extract<AtomicClue, { type: 'at-end' }> =>
      clue.type === 'at-end' && clue.entity.categoryId === category.id,
    );
    return [category.id, permutations(category.values).filter((permutation) =>
      unary.every((clue) => permutation[clue.position] === clue.entity.value)
      && endClues.every((clue) => permutation[0] === clue.entity.value || permutation.at(-1) === clue.entity.value),
    )] as const;
  }));
  let total = 0;
  const assignments: PlayerBoardState['assignments'] = Object.fromEntries(
    puzzle.categories.map((category) => [category.id, Array(puzzle.positions).fill(null)]),
  );
  const search = (remaining: typeof puzzle.categories) => {
    if (total >= max) return;
    if (remaining.length === 0) {
      const board: PlayerBoardState = { assignments, exclusions: {} };
      if (constraints.every((clue) => evaluateClue(clue, board) === 'matched')) total += 1;
      return;
    }
    const assigned = new Set(puzzle.categories.filter((category) => assignments[category.id].some(Boolean)).map((category) => category.id));
    const category = [...remaining].sort((left, right) => {
      const score = (candidate: typeof left) => constraints.reduce((totalScore, clue) => {
        const involved = clueCategories(clue);
        if (!involved.includes(candidate.id)) return totalScore;
        const linkedToWork = involved.some((id) => id !== candidate.id && assigned.has(id));
        const unary = involved.length === 1;
        return totalScore + (linkedToWork ? 100 : 0) + (unary ? 30 : 0) + 1;
      }, 0);
      return score(right) - score(left);
    })[0];
    for (const permutation of candidates.get(category.id) ?? []) {
      assignments[category.id] = permutation;
      const board: PlayerBoardState = { assignments, exclusions: {} };
      if (constraints.every((clue) => evaluateClue(clue, board) !== 'contradicted')) {
        search(remaining.filter((entry) => entry.id !== category.id));
      }
      if (total >= max) break;
    }
    assignments[category.id] = Array(puzzle.positions).fill(null);
  };
  search(puzzle.categories);
  return total;
}

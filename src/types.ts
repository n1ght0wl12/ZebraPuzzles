export type Difficulty = 'very-easy' | 'easy' | 'medium' | 'hard' | 'very-hard';

export interface Category {
  id: string;
  label: string;
  values: string[];
}

export interface Entity {
  categoryId: string;
  value: string;
}

export type AtomicClue =
  | { id: string; type: 'at-position'; entity: Entity; position: number; text: string }
  | { id: string; type: 'same-position'; left: Entity; right: Entity; text: string }
  | { id: string; type: 'adjacent'; left: Entity; right: Entity; text: string }
  | { id: string; type: 'immediately-before'; left: Entity; right: Entity; text: string }
  | { id: string; type: 'before'; left: Entity; right: Entity; text: string }
  | { id: string; type: 'at-end'; entity: Entity; text: string }
  | { id: string; type: 'between'; left: Entity; middle: Entity; right: Entity; text: string };

export type Clue = AtomicClue;

export interface PuzzleDefinition {
  version: 3;
  id: string;
  title: string;
  subtitle: string;
  difficulty: Difficulty;
  positions: number;
  categories: Category[];
  clues: Clue[];
  solution: Record<string, string[]>;
  generated?: boolean;
}

export type ClueStatus = 'neutral' | 'matched' | 'contradicted';

export interface PlayerBoardState {
  assignments: Record<string, Array<string | null>>;
  exclusions: Record<string, boolean>;
}

export interface PuzzleProgress {
  puzzle: PuzzleDefinition;
  board: PlayerBoardState;
  elapsedSeconds: number;
  completed: boolean;
}

export interface PuzzleRepository {
  list(difficulty?: Difficulty): PuzzleDefinition[];
  get(id: string): PuzzleDefinition | undefined;
  random(difficulty: Difficulty): PuzzleDefinition;
}

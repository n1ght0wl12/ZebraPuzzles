import type { Difficulty, PuzzleProgress } from './types';

const ACTIVE_KEY = 'zebra-logic-active-v3';
const PUZZLE_CACHE_KEY = 'zebra-logic-puzzle-cache-v3';
const HISTORY_KEY = 'zebra-logic-completion-history-v3';

export interface CompletionRecord {
  puzzleId: string;
  title: string;
  difficulty: Difficulty;
  elapsedSeconds: number;
  completedAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T; } catch { return fallback; }
}

export function loadProgress(): PuzzleProgress | null {
  return readJson<PuzzleProgress | null>(ACTIVE_KEY, null);
}

export function saveProgress(progress: PuzzleProgress | null) {
  if (!progress) localStorage.removeItem(ACTIVE_KEY);
  else localStorage.setItem(ACTIVE_KEY, JSON.stringify(progress));
}

export function loadPuzzleProgress(puzzleId: string): PuzzleProgress | null {
  return readJson<Record<string, PuzzleProgress>>(PUZZLE_CACHE_KEY, {})[puzzleId] ?? null;
}

export function savePuzzleProgress(progress: PuzzleProgress) {
  const cache = readJson<Record<string, PuzzleProgress>>(PUZZLE_CACHE_KEY, {});
  cache[progress.puzzle.id] = progress;
  localStorage.setItem(PUZZLE_CACHE_KEY, JSON.stringify(cache));
}

export function loadCompletionHistory(): CompletionRecord[] {
  return readJson<CompletionRecord[]>(HISTORY_KEY, []);
}

export function recordCompletion(progress: PuzzleProgress): CompletionRecord[] {
  const record: CompletionRecord = {
    puzzleId: progress.puzzle.id,
    title: progress.puzzle.title,
    difficulty: progress.puzzle.difficulty,
    elapsedSeconds: progress.elapsedSeconds,
    completedAt: new Date().toISOString(),
  };
  const history = [record, ...loadCompletionHistory()].slice(0, 50);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  return history;
}

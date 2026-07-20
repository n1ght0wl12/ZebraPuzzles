import { useEffect, useMemo, useState } from 'react';
import { createBoard, evaluateClue, exclusionKey, isComplete, isSolved } from './logic';
import { localPuzzleRepository } from './puzzles';
import { loadCompletionHistory, loadProgress, loadPuzzleProgress, recordCompletion, saveProgress, savePuzzleProgress } from './storage';
import type { Category, ClueStatus, Difficulty, PlayerBoardState, PuzzleDefinition, PuzzleProgress } from './types';

const difficultyLabel: Record<Difficulty, string> = {
  'very-easy': 'Very Easy',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  'very-hard': 'Very Hard',
};
const cloneBoard = (board: PlayerBoardState): PlayerBoardState => JSON.parse(JSON.stringify(board));
const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
const clueStatusSnapshot = (puzzle: PuzzleDefinition, board: PlayerBoardState): Record<string, ClueStatus> =>
  Object.fromEntries(puzzle.clues.map((clue) => [clue.id, evaluateClue(clue, board)]));

export default function App() {
  const saved = useMemo(loadProgress, []);
  const [active, setActive] = useState<PuzzleProgress | null>(saved);
  const [screen, setScreen] = useState<'library' | 'puzzle'>(saved ? 'puzzle' : 'library');
  const [filter, setFilter] = useState<'all' | Difficulty>('all');
  const [history, setHistory] = useState<PlayerBoardState[]>([]);
  const [clueStatuses, setClueStatuses] = useState<Record<string, ClueStatus> | null>(null);
  const [autoCheck, setAutoCheck] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [completionNotice, setCompletionNotice] = useState<string | null>(null);
  const [completionHistory, setCompletionHistory] = useState(loadCompletionHistory);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    saveProgress(active);
    if (active) savePuzzleProgress(active);
  }, [active]);
  useEffect(() => {
    if (!openMenu) return;
    const closeOnOutsidePress = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && !target.closest('[data-choice-menu]')) setOpenMenu(null);
    };
    document.addEventListener('mousedown', closeOnOutsidePress);
    return () => document.removeEventListener('mousedown', closeOnOutsidePress);
  }, [openMenu]);
  useEffect(() => {
    if (!active || active.completed || paused || screen !== 'puzzle') return;
    const timer = window.setInterval(() => setActive((current) => current ? { ...current, elapsedSeconds: current.elapsedSeconds + 1 } : null), 1000);
    return () => window.clearInterval(timer);
  }, [active?.puzzle.id, active?.completed, paused, screen]);

  const startPuzzle = (puzzle: PuzzleDefinition) => {
    const cached = loadPuzzleProgress(puzzle.id);
    const restored = cached && cached.puzzle.version === puzzle.version && cached.puzzle.positions === puzzle.positions
      ? { ...cached, puzzle }
      : { puzzle, board: createBoard(puzzle), elapsedSeconds: 0, completed: false };
    setActive(restored);
    setHistory([]); setClueStatuses(null); setPaused(false); setShowCelebration(false); setShowResetConfirm(false); setCompletionNotice(null); setScreen('puzzle'); window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const mutateBoard = (change: (board: PlayerBoardState) => void) => {
    if (!active || active.completed) return;
    const board = cloneBoard(active.board);
    change(board);
    setHistory((past) => [...past.slice(-24), cloneBoard(active.board)]);
    const solved = isSolved(active.puzzle, board);
    const complete = isComplete(active.puzzle, board);
    setActive((current) => current ? { ...current, board, completed: solved } : null);
    // A completed board is always evaluated so an incorrect finish shows the
    // specific red clue marks alongside its completion warning. Incomplete
    // boards retain their last manual result unless Auto check is enabled.
    if (autoCheck || complete) setClueStatuses(clueStatusSnapshot(active.puzzle, board));
    if (solved) {
      setCompletionHistory(recordCompletion({ ...active, board, completed: true }));
      setShowCelebration(true);
      setCompletionNotice(null);
    } else {
      setCompletionNotice(complete ? 'Something is not quite right. One or more answers do not fit the puzzle.' : null);
    }
    setOpenMenu(null);
  };

  const selectValue = (categoryId: string, position: number, value: string | null) => mutateBoard((board) => {
    const column = board.assignments[categoryId];
    if (value && column.some((assigned, index) => index !== position && assigned === value)) return;
    column[position] = value;
    if (value) delete board.exclusions[exclusionKey(categoryId, position, value)];
  });

  const toggleExclusion = (categoryId: string, position: number, value: string) => mutateBoard((board) => {
    const key = exclusionKey(categoryId, position, value);
    if (board.assignments[categoryId][position] === value) board.assignments[categoryId][position] = null;
    if (board.exclusions[key]) delete board.exclusions[key]; else board.exclusions[key] = true;
  });

  const undo = () => {
    const previous = history.at(-1);
    if (!active || !previous) return;
    setActive({ ...active, board: previous }); setHistory((past) => past.slice(0, -1)); setCompletionNotice(null);
  };

  const reset = () => {
    if (!active) return;
    setActive({ ...active, board: createBoard(active.puzzle), completed: false }); setHistory([]); setCompletionNotice(null);
    setShowResetConfirm(false);
  };

  const checkClues = () => {
    if (!active) return;
    setClueStatuses(clueStatusSnapshot(active.puzzle, active.board));
    if (!active.completed && isSolved(active.puzzle, active.board)) {
      setCompletionHistory(recordCompletion({ ...active, completed: true }));
      setActive({ ...active, completed: true });
    }
  };

  const toggleAutoCheck = () => setAutoCheck((enabled) => {
    const next = !enabled;
    if (next && active) setClueStatuses(clueStatusSnapshot(active.puzzle, active.board));
    return next;
  });

  const puzzles = localPuzzleRepository.list(filter === 'all' ? undefined : filter);
  return <main>
    <header className="topbar">
      <button className="brand" onClick={() => setScreen('library')} aria-label="Open puzzle library"><span className="zebra-mark">Z</span><span>Zebra <b>Logic</b></span></button>
      <div className="top-actions"><button className="text-button" onClick={() => setShowHelp(true)}>How to play</button>{active && <button className="text-button" onClick={() => setScreen('puzzle')}>Resume</button>}</div>
    </header>

    {screen === 'library' || !active ? <section className="library">
      <div className="hero"><div><p className="eyebrow">ORIGINAL LOGIC PUZZLES</p><h1>Make every clue<br /><em>click.</em></h1><p>Match people, colors, favorites, and little details—one clever deduction at a time.</p></div><div className="hero-art" aria-hidden="true"><span>?</span><i>✓</i><b>×</b></div></div>
      <div className="library-toolbar"><div className="filter-group" aria-label="Difficulty filter">{(['all', 'very-easy', 'easy', 'medium', 'hard', 'very-hard'] as const).map((difficulty) => <button key={difficulty} className={filter === difficulty ? 'filter active' : 'filter'} onClick={() => setFilter(difficulty)}>{difficulty === 'all' ? 'All puzzles' : difficultyLabel[difficulty]}</button>)}</div><div className="random-group"><span>Feeling spontaneous?</span>{(['very-easy', 'easy', 'medium', 'hard', 'very-hard'] as Difficulty[]).map((difficulty) => <button key={difficulty} className={`random ${difficulty}`} onClick={() => startPuzzle(localPuzzleRepository.random(difficulty))}>Random {difficultyLabel[difficulty]}</button>)}</div></div>
      <div className="puzzle-grid">{puzzles.map((puzzle) => { const cached = loadPuzzleProgress(puzzle.id); return <article className="puzzle-card" key={puzzle.id}><div className={`badge ${puzzle.difficulty}`}>{difficultyLabel[puzzle.difficulty]}</div><div className="card-icon">{puzzle.title.split(' ').at(-1)?.slice(0, 1)}</div><h2>{puzzle.title}</h2><p>{puzzle.subtitle}</p><footer><span>{cached?.completed ? 'Solved' : cached ? 'Saved progress' : `${puzzle.positions} positions`}</span><button onClick={() => startPuzzle(puzzle)}>{cached && !cached.completed ? 'Resume' : 'Play'} <span aria-hidden="true">→</span></button></footer></article>; })}</div>
      {completionHistory.length > 0 && <section className="history-section"><p className="eyebrow">COMPLETION HISTORY</p><h2>Recent solves</h2><div className="history-list">{completionHistory.slice(0, 5).map((record, index) => <article key={`${record.puzzleId}-${record.completedAt}-${index}`}><span className={`badge ${record.difficulty}`}>{difficultyLabel[record.difficulty]}</span><b>{record.title}</b><small>{formatTime(record.elapsedSeconds)} · {new Date(record.completedAt).toLocaleDateString()}</small></article>)}</div></section>}
    </section> : <PuzzleScreen active={active} completionNotice={completionNotice} clueStatuses={clueStatuses} autoCheck={autoCheck} openMenu={openMenu} onSetMenu={setOpenMenu} onSelect={selectValue} onExclude={toggleExclusion} onUndo={undo} onReset={() => setShowResetConfirm(true)} onCheck={checkClues} onToggleAutoCheck={toggleAutoCheck} onPause={() => setPaused(true)} onLibrary={() => setScreen('library')} />}

    {showHelp && <Help onClose={() => setShowHelp(false)} />}
    {showResetConfirm && <ResetConfirmation onCancel={() => setShowResetConfirm(false)} onConfirm={reset} />}
    {paused && <PauseOverlay onResume={() => setPaused(false)} />}
    {active?.completed && showCelebration && <Celebration puzzle={active.puzzle} elapsed={active.elapsedSeconds} onClose={() => setShowCelebration(false)} onNext={() => startPuzzle(localPuzzleRepository.random(active.puzzle.difficulty))} onLibrary={() => { setActive(null); setScreen('library'); }} />}
  </main>;
}

interface PuzzleScreenProps { active: PuzzleProgress; completionNotice: string | null; clueStatuses: Record<string, ClueStatus> | null; autoCheck: boolean; openMenu: string | null; onSetMenu: (value: string | null) => void; onSelect: (category: string, position: number, value: string | null) => void; onExclude: (category: string, position: number, value: string) => void; onUndo: () => void; onReset: () => void; onCheck: () => void; onToggleAutoCheck: () => void; onPause: () => void; onLibrary: () => void; }

function PuzzleScreen({ active, completionNotice, clueStatuses, autoCheck, openMenu, onSetMenu, onSelect, onExclude, onUndo, onReset, onCheck, onToggleAutoCheck, onPause, onLibrary }: PuzzleScreenProps) {
  const { puzzle, board } = active;
  return <section className="puzzle-page">
    <button className="back" onClick={onLibrary}>← Puzzle library</button>
    <div className="puzzle-heading"><div><div className={`badge ${puzzle.difficulty}`}>{difficultyLabel[puzzle.difficulty]}</div><h1>{puzzle.title}</h1><p>{puzzle.subtitle}</p></div><div className="timer"><small>TIME</small><strong>{formatTime(active.elapsedSeconds)}</strong><span>saved on this device</span></div></div>
    <div className="puzzle-layout"><div className="board-column"><div className="control-row"><button onClick={onUndo}>↶ Undo</button><button onClick={onReset}>↺ Reset grid</button><button onClick={onPause}>Ⅱ Pause</button></div>
      <div className="table-wrap"><table className="solution-table"><thead><tr><th>Category</th>{Array.from({ length: puzzle.positions }, (_, position) => <th key={position}>#{position + 1}</th>)}</tr></thead><tbody>{puzzle.categories.map((category) => <tr key={category.id}><th>{category.label}</th>{Array.from({ length: puzzle.positions }, (_, position) => <td key={position}><ChoiceMenu category={category} categoryId={category.id} position={position} board={board} open={openMenu === `${category.id}-${position}`} onOpen={() => onSetMenu(openMenu === `${category.id}-${position}` ? null : `${category.id}-${position}`)} onSelect={onSelect} onExclude={onExclude} /></td>)}</tr>)}</tbody></table></div>
    </div>{completionNotice && <div className="completion-notice" role="status"><span>!</span><div><b>Something is not quite right.</b><p>{completionNotice.replace('Something is not quite right. ', '')}</p></div></div>}<aside className="clue-column"><div className="clue-header"><div><p className="eyebrow">CLUES</p><h2>Follow the trail</h2></div><div className="clue-actions"><label className="auto-check"><input type="checkbox" checked={autoCheck} onChange={onToggleAutoCheck} /> Auto check<span className="auto-check-tip" role="tooltip">Rechecks clues after every dropdown selection.</span></label><button className="check-button" onClick={onCheck}>Check clues</button></div></div><ol className="clue-list">{puzzle.clues.map((clue) => { const status = clueStatuses?.[clue.id] ?? 'neutral'; return <li key={clue.id} className={`clue ${status}`}><span className="status" aria-label={status}>{status === 'matched' ? '✓' : status === 'contradicted' ? '×' : '○'}</span><span>{clue.text}</span></li>; })}</ol></aside></div>
  </section>;
}

function ChoiceMenu({ category, categoryId, position, board, open, onOpen, onSelect, onExclude }: { category: Category; categoryId: string; position: number; board: PlayerBoardState; open: boolean; onOpen: () => void; onSelect: PuzzleScreenProps['onSelect']; onExclude: PuzzleScreenProps['onExclude']; }) {
  const selected = board.assignments[categoryId][position];
  return <div className="choice-menu" data-choice-menu><button className={selected ? 'choice-trigger chosen' : 'choice-trigger'} onClick={onOpen} aria-expanded={open}>{selected ?? 'Select'} <span>⌄</span></button>{open && <div className="choice-popover" role="menu"><button className="clear-option" onClick={() => onSelect(categoryId, position, null)}>Clear selection</button>{category.values.map((value) => { const excluded = !!board.exclusions[exclusionKey(categoryId, position, value)]; const usedElsewhere = board.assignments[categoryId].some((entry, index) => index !== position && entry === value); return <div className={excluded ? 'choice-option excluded' : 'choice-option'} key={value}><button disabled={usedElsewhere || excluded} onClick={() => onSelect(categoryId, position, value)}>{value}{usedElsewhere && <small> used</small>}</button><button className="exclude-button" onClick={() => onExclude(categoryId, position, value)} aria-label={`${excluded ? 'Allow' : 'Exclude'} ${value}`}>{excluded ? 'Undo' : 'Not'}</button></div>; })}</div>}</div>;
}

function Help({ onClose }: { onClose: () => void }) { return <div className="modal-backdrop" role="presentation"><section className="modal help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title"><button className="modal-close" onClick={onClose} aria-label="Close help">×</button><p className="eyebrow">HOW TO PLAY</p><h2 id="help-title">Find the one arrangement that fits every clue.</h2><div className="help-steps"><article><span>1</span><div><h3>Fill your table</h3><p>Choose one unique answer per cell. A value used in a column becomes unavailable elsewhere.</p></div></article><article><span>2</span><div><h3>Save “not this” notes</h3><p>Open any dropdown and press Not beside an option. The row turns red until you undo that note.</p></div></article><article><span>3</span><div><h3>Check when you choose</h3><p>Check Clues turns proven clues green and contradictions red. It never checks automatically.</p></div></article></div><button className="primary" onClick={onClose}>Let’s solve</button></section></div>; }

function ResetConfirmation({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) { return <div className="modal-backdrop"><section className="modal reset-modal" role="dialog" aria-modal="true" aria-labelledby="reset-title"><p className="eyebrow">RESET PUZZLE</p><h2 id="reset-title">Start this grid over?</h2><p>Your selections and Not notes will be cleared. Your timer stays exactly where it is.</p><div className="reset-actions"><button onClick={onCancel}>Keep solving</button><button className="primary" onClick={onConfirm}>Reset grid</button></div></section></div>; }

function PauseOverlay({ onResume }: { onResume: () => void }) { return <section className="pause-overlay" role="dialog" aria-modal="true" aria-label="Puzzle paused"><div className="pause-card"><span className="pause-symbol">Ⅱ</span><p className="eyebrow">TIMER PAUSED</p><h2>Take a breather.</h2><p>The board and clues are covered until you resume, so your solving time stays fair.</p><button className="primary" onClick={onResume}>Resume puzzle</button></div></section>; }

function Celebration({ puzzle, elapsed, onClose, onNext, onLibrary }: { puzzle: PuzzleDefinition; elapsed: number; onClose: () => void; onNext: () => void; onLibrary: () => void }) { return <div className="modal-backdrop"><section className="modal celebration" role="dialog" aria-modal="true"><button className="modal-close" onClick={onClose} aria-label="Close celebration">×</button><div className="confetti">✦ ✷ ★ ✦</div><p className="eyebrow">PUZZLE SOLVED</p><h2>Every clue clicked!</h2><p>You finished <b>{puzzle.title}</b> in <b>{formatTime(elapsed)}</b>.</p><div className="celebration-actions"><button className="primary" onClick={onNext}>Another {difficultyLabel[puzzle.difficulty]} puzzle</button><button onClick={onClose}>View completed puzzle</button><button onClick={onLibrary}>Back to library</button></div></section></div>; }

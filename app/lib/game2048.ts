export type Cell = number | 0;
export type Board = Cell[][];

export type MoveDirection = "left" | "right" | "up" | "down";

export interface MoveResult {
  board: Board;
  scoreGained: number;
  moved: boolean;
  mergedPositions?: Array<{ r: number; c: number }>;
  mergedMappings?: Array<{ target: { r: number; c: number }; sources: Array<{ r: number; c: number }>; sourceValue: number; targetValue: number }>;
}

export interface GameState {
  board: Board;
  score: number;
  won: boolean;
  over: boolean;
  lastSpawn?: { r: number; c: number } | null;
  lastMerged?: Array<{ r: number; c: number }>;
  lastMergedMappings?: Array<{ target: { r: number; c: number }; sources: Array<{ r: number; c: number }>; sourceValue: number; targetValue: number }>;
}

export function createEmptyBoard(size: number): Board {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => 0 as Cell));
}

export function getEmptyPositions(board: Board): Array<{ r: number; c: number }> {
  const empty: Array<{ r: number; c: number }> = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) empty.push({ r, c });
    }
  }
  return empty;
}

export function addRandomTile(board: Board, rng: () => number = Math.random): Board {
  const empty = getEmptyPositions(board);
  if (empty.length === 0) return board;
  const { r, c } = empty[Math.floor(rng() * empty.length)];
  const value = rng() < 0.9 ? 2 : 4;
  const next = board.map(row => row.slice());
  next[r][c] = value;
  return next;
}

export function addRandomTileWithPos(
  board: Board,
  rng: () => number = Math.random
): { board: Board; position: { r: number; c: number } | null } {
  const empty = getEmptyPositions(board);
  if (empty.length === 0) return { board, position: null };
  const { r, c } = empty[Math.floor(rng() * empty.length)];
  const value = rng() < 0.9 ? 2 : 4;
  const next = board.map(row => row.slice());
  next[r][c] = value;
  return { board: next, position: { r, c } };
}

function compressAndMergeRowLeft(row: Cell[]): { row: Cell[]; gained: number; moved: boolean; mergedCols: number[] } {
  const nonZero = row.filter(v => v !== 0);
  const merged: number[] = [];
  let score = 0;
  const mergedCols: number[] = [];
  for (let i = 0; i < nonZero.length; i++) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const sum = (nonZero[i] as number) + (nonZero[i + 1] as number);
      merged.push(sum);
      score += sum;
      mergedCols.push(merged.length - 1);
      i++; // skip next
    } else {
      merged.push(nonZero[i] as number);
    }
  }
  while (merged.length < row.length) merged.push(0);
  const moved = merged.some((v, idx) => v !== row[idx]);
  return { row: merged as Cell[], gained: score, moved, mergedCols };
}

function reverseRow(row: Cell[]): Cell[] {
  const r = row.slice().reverse();
  return r;
}

function transpose(board: Board): Board {
  const size = board.length;
  const t: Board = createEmptyBoard(size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      t[c][r] = board[r][c];
    }
  }
  return t;
}

export function move(board: Board, dir: MoveDirection): MoveResult {
  const size = board.length;
  let working: Board = board.map(row => row.slice());
  let totalGained = 0;
  let anyMoved = false;
  const mergedPositions: Array<{ r: number; c: number }> = [];
  const mergedMappings: Array<{ target: { r: number; c: number }; sources: Array<{ r: number; c: number }>; sourceValue: number; targetValue: number }> = [];

  if (dir === "left") {
    working = working.map((row, r) => {
      // Track original columns for non-zero values
      const nonZeroCols: number[] = [];
      const nonZeroVals: number[] = [];
      for (let c = 0; c < row.length; c++) {
        if (row[c] !== 0) {
          nonZeroVals.push(row[c] as number);
          nonZeroCols.push(c);
        }
      }
      const res = compressAndMergeRowLeft(row);
      // Build mappings using nonZero arrays
      let writeCol = 0;
      for (let i = 0; i < nonZeroVals.length; i++) {
        if (i + 1 < nonZeroVals.length && nonZeroVals[i] === nonZeroVals[i + 1]) {
          mergedPositions.push({ r, c: writeCol });
          mergedMappings.push({ target: { r, c: writeCol }, sources: [{ r, c: nonZeroCols[i] }, { r, c: nonZeroCols[i + 1] }], sourceValue: nonZeroVals[i], targetValue: nonZeroVals[i] * 2 });
          i++;
        }
        writeCol++;
      }
      totalGained += res.gained;
      anyMoved = anyMoved || res.moved;
      return res.row;
    });
  } else if (dir === "right") {
    working = working.map((row, r) => {
      const nonZeroCols: number[] = [];
      const nonZeroVals: number[] = [];
      for (let c = row.length - 1; c >= 0; c--) {
        if (row[c] !== 0) {
          nonZeroVals.push(row[c] as number);
          nonZeroCols.push(c);
        }
      }
      const reversed = reverseRow(row);
      const res = compressAndMergeRowLeft(reversed);
      let writeColFromRight = 0;
      for (let i = 0; i < nonZeroVals.length; i++) {
        if (i + 1 < nonZeroVals.length && nonZeroVals[i] === nonZeroVals[i + 1]) {
          const targetCol = row.length - 1 - writeColFromRight;
          mergedPositions.push({ r, c: targetCol });
          mergedMappings.push({ target: { r, c: targetCol }, sources: [{ r, c: nonZeroCols[i] }, { r, c: nonZeroCols[i + 1] }], sourceValue: nonZeroVals[i], targetValue: nonZeroVals[i] * 2 });
          i++;
        }
        writeColFromRight++;
      }
      totalGained += res.gained;
      anyMoved = anyMoved || res.moved;
      return reverseRow(res.row);
    });
  } else if (dir === "up") {
    const t = transpose(working);
    const processed = t.map((row, c) => {
      const nonZeroRows: number[] = [];
      const nonZeroVals: number[] = [];
      for (let rIdx = 0; rIdx < row.length; rIdx++) {
        if (row[rIdx] !== 0) {
          nonZeroVals.push(row[rIdx] as number);
          nonZeroRows.push(rIdx);
        }
      }
      const res = compressAndMergeRowLeft(row);
      let writeRow = 0;
      for (let i = 0; i < nonZeroVals.length; i++) {
        if (i + 1 < nonZeroVals.length && nonZeroVals[i] === nonZeroVals[i + 1]) {
          mergedPositions.push({ r: writeRow, c });
          mergedMappings.push({ target: { r: writeRow, c }, sources: [{ r: nonZeroRows[i], c }, { r: nonZeroRows[i + 1], c }], sourceValue: nonZeroVals[i], targetValue: nonZeroVals[i] * 2 });
          i++;
        }
        writeRow++;
      }
      totalGained += res.gained;
      anyMoved = anyMoved || res.moved;
      return res.row;
    });
    working = transpose(processed);
  } else if (dir === "down") {
    const t = transpose(working);
    const processed = t.map((row, c) => {
      const nonZeroRows: number[] = [];
      const nonZeroVals: number[] = [];
      for (let rIdx = row.length - 1; rIdx >= 0; rIdx--) {
        if (row[rIdx] !== 0) {
          nonZeroVals.push(row[rIdx] as number);
          nonZeroRows.push(rIdx);
        }
      }
      const reversed = reverseRow(row);
      const res = compressAndMergeRowLeft(reversed);
      let writeRowFromBottom = 0;
      for (let i = 0; i < nonZeroVals.length; i++) {
        if (i + 1 < nonZeroVals.length && nonZeroVals[i] === nonZeroVals[i + 1]) {
          const targetRow = row.length - 1 - writeRowFromBottom;
          mergedPositions.push({ r: targetRow, c });
          mergedMappings.push({ target: { r: targetRow, c }, sources: [{ r: nonZeroRows[i], c }, { r: nonZeroRows[i + 1], c }], sourceValue: nonZeroVals[i], targetValue: nonZeroVals[i] * 2 });
          i++;
        }
        writeRowFromBottom++;
      }
      totalGained += res.gained;
      anyMoved = anyMoved || res.moved;
      return reverseRow(res.row);
    });
    working = transpose(processed);
  }

  return { board: working, scoreGained: totalGained, moved: anyMoved, mergedPositions, mergedMappings };
}

export function canMove(board: Board): boolean {
  if (getEmptyPositions(board).length > 0) return true;
  const size = board.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const v = board[r][c];
      if ((r + 1 < size && board[r + 1][c] === v) || (c + 1 < size && board[r][c + 1] === v)) {
        return true;
      }
    }
  }
  return false;
}

export function has2048(board: Board): boolean {
  return board.some(row => row.some(v => v >= 2048));
}

export function startGame(size: number, rng: () => number = Math.random): GameState {
  let board = createEmptyBoard(size);
  board = addRandomTile(board, rng);
  board = addRandomTile(board, rng);
  return { board, score: 0, won: false, over: false, lastSpawn: null, lastMerged: [], lastMergedMappings: [] };
}

export function step(state: GameState, dir: MoveDirection, rng: () => number = Math.random): GameState {
  if (state.over || state.won) return state;
  const res = move(state.board, dir);
  if (!res.moved) return state; // ignore no-op moves
  let nextBoard = res.board;
  const spawn = addRandomTileWithPos(nextBoard, rng);
  nextBoard = spawn.board;
  const won = state.won || has2048(nextBoard);
  const over = !won && !canMove(nextBoard);
  return {
    board: nextBoard,
    score: state.score + res.scoreGained,
    won,
    over,
    lastSpawn: spawn.position,
    lastMerged: res.mergedPositions || [],
    lastMergedMappings: res.mergedMappings || [],
  };
}

export function withSize(state: GameState, size: number, rng: () => number = Math.random): GameState {
  return startGame(size, rng);
}

export function cloneBoard(board: Board): Board {
  return board.map(row => row.slice());
}



export type Player = 'X' | 'O';
export type Cell = Player | null;
export type Board = Cell[];

export interface GameOutcome {
  winner: Player | 'draw' | null;
  line?: [number, number, number];
}

const WINNING_COMBOS: [number, number, number][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function checkWinner(board: Board): GameOutcome {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a] as Player, line: combo };
    }
  }

  if (board.every((cell) => cell !== null)) {
    return { winner: 'draw' };
  }

  return { winner: null };
}

/**
 * Minimax recursive evaluation
 */
function minimax(board: Board, depth: number, isMaximizing: boolean, ai: Player, human: Player): number {
  const result = checkWinner(board);

  if (result.winner === ai) return 10 - depth;
  if (result.winner === human) return depth - 10;
  if (result.winner === 'draw') return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let i = 0; i < board.length; i++) {
      if (board[i] === null) {
        board[i] = ai;
        const score = minimax(board, depth + 1, false, ai, human);
        board[i] = null;
        bestScore = Math.max(score, bestScore);
      }
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let i = 0; i < board.length; i++) {
      if (board[i] === null) {
        board[i] = human;
        const score = minimax(board, depth + 1, true, ai, human);
        board[i] = null;
        bestScore = Math.min(score, bestScore);
      }
    }
    return bestScore;
  }
}

/**
 * Returns the mathematically optimal next move index (0-8)
 */
export function getBestMove(board: Board, ai: Player = 'O', human: Player = 'X'): number {
  let bestScore = -Infinity;
  let move = -1;

  for (let i = 0; i < board.length; i++) {
    if (board[i] === null) {
      board[i] = ai;
      const score = minimax(board, 0, false, ai, human);
      board[i] = null;

      if (score > bestScore) {
        bestScore = score;
        move = i;
      }
    }
  }

  return move;
}

export const BANTER_OPENINGS = [
  "Mwaiseni mukwai. Let's see your opening move.",
  "You lost the page. Can you keep up with the ledger?",
  "A bold player never leaves the center unhedged.",
];

export const BANTER_BLOCKS = [
  "Budget balanced. That lane is closed, mukwai.",
  "Diversified into that square already. Try another.",
  "A prudent financial advisor checks both diagonals.",
  "That move was flagged by our risk assessment team.",
];

export const BANTER_ADVANCING = [
  "Compound interest is working in my favor.",
  "Building capital square by square.",
  "Clean risk-to-reward ratio right here.",
];

export const BANTER_AI_WINS = [
  "Cash flow positive! Ba Ponono takes the round.",
  "Calculated down to the last Ngwee. Settle it in round two?",
  "The house ledger remains balanced. Rematch?",
];

export const BANTER_DRAWS = [
  "A balanced ledger. Clean stalemate, mukwai.",
  "Equilibrium achieved. Evenly matched.",
  "Neither profit nor loss. Let's break the tie.",
];

export const BANTER_PLAYER_WINS = [
  "Exceptional negotiation tactics! You cracked the vault!",
  "Unhedged risk on my part. Outstanding strategy, mukwai!",
];

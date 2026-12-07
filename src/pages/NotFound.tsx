import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { sounds } from '@/lib/sound';
import {
  checkWinner,
  getBestMove,
  Board,
  Player,
  BANTER_OPENINGS,
  BANTER_BLOCKS,
  BANTER_AI_WINS,
  BANTER_DRAWS,
  BANTER_PLAYER_WINS,
} from '@/lib/tic-tac-toe';
import { CelebrationRibbons } from '@/components/CelebrationRibbons';
import { haptics } from '@/lib/haptics';

const INITIAL_BOARD: Board = Array(9).fill(null);

const NotFound = () => {
  const location = useLocation();

  const [board, setBoard] = useState<Board>(INITIAL_BOARD);
  const [turn, setTurn] = useState<Player>('X'); // Learner = X, Ba Ponono = O
  const [outcome, setOutcome] = useState<ReturnType<typeof checkWinner>>({ winner: null });
  const [banter, setBanter] = useState<string>(BANTER_OPENINGS[0]);
  const [scores, setScores] = useState({ player: 0, ai: 0, ties: 0 });
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    console.error(
      "404 Error: Learner accessed missing route:",
      location.pathname
    );
  }, [location.pathname]);

  // Handle Ba Ponono's turn
  const runAiTurn = useCallback(
    (currentBoard: Board) => {
      const bestMove = getBestMove(currentBoard, 'O', 'X');
      if (bestMove === -1) return;

      const nextBoard = [...currentBoard];
      nextBoard[bestMove] = 'O';
      setBoard(nextBoard);
      haptics.tap();

      const res = checkWinner(nextBoard);
      if (res.winner) {
        setOutcome(res);
        if (res.winner === 'O') {
          setScores((prev) => ({ ...prev, ai: prev.ai + 1 }));
          setBanter(BANTER_AI_WINS[Math.floor(Math.random() * BANTER_AI_WINS.length)]);
          haptics.warning();
        } else if (res.winner === 'draw') {
          setScores((prev) => ({ ...prev, ties: prev.ties + 1 }));
          setBanter(BANTER_DRAWS[Math.floor(Math.random() * BANTER_DRAWS.length)]);
        }
      } else {
        setTurn('X');
        setBanter(BANTER_BLOCKS[Math.floor(Math.random() * BANTER_BLOCKS.length)]);
      }
    },
    []
  );

  const handleCellClick = (index: number) => {
  haptics.tap();
  sounds.tap();
    if (board[index] !== null || outcome.winner !== null || turn !== 'X') {
      return;
    }

    haptics.tap();
    const nextBoard = [...board];
    nextBoard[index] = 'X';
    setBoard(nextBoard);

    const res = checkWinner(nextBoard);
    if (res.winner) {
      setOutcome(res);
      if (res.winner === 'X') {
        setScores((prev) => ({ ...prev, player: prev.player + 1 }));
        setBanter(BANTER_PLAYER_WINS[Math.floor(Math.random() * BANTER_PLAYER_WINS.length)]);
        setCelebrating(true);
      } else if (res.winner === 'draw') {
        setScores((prev) => ({ ...prev, ties: prev.ties + 1 }));
        setBanter(BANTER_DRAWS[Math.floor(Math.random() * BANTER_DRAWS.length)]);
      }
      return;
    }

    setTurn('O');
    setTimeout(() => {
      runAiTurn(nextBoard);
    }, 420);
  };

  const handleResetGame = () => {
    haptics.tap();
    setBoard(INITIAL_BOARD);
    setTurn('X');
    setOutcome({ winner: null });
    setCelebrating(false);
    setBanter(BANTER_OPENINGS[Math.floor(Math.random() * BANTER_OPENINGS.length)]);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between items-center px-4 py-8 sm:py-12 select-none relative overflow-x-hidden">
      {/* Shared Victory Ribbons */}
      <CelebrationRibbons
        active={celebrating}
        title="VAULT CRACKED · FINLIT 404 CHAMPION"
        subtitle="MASTERFUL TACTICS · BA PONONO CONCEDES THE LEDGER"
        onComplete={() => setCelebrating(false)}
      />

      {/* Header Info */}
      <header className="text-center max-w-xl mx-auto space-y-2 pt-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
          <span>Ledger Mismatch · 404</span>
        </div>

        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight">
          YOU LOST THE PAGE.
          <span className="block text-muted-foreground font-medium text-lg sm:text-xl mt-1">
            Let's see if you can win this game.
          </span>
        </h1>

        {/* Live Score Tally */}
        <div className="inline-flex items-center gap-3 text-xs sm:text-sm text-muted-foreground pt-1 font-mono">
          <span className="font-semibold text-foreground">Ba Ponono: {scores.ai}</span>
          <span>·</span>
          <span className="font-semibold text-primary">You: {scores.player}</span>
          <span>·</span>
          <span>Ties: {scores.ties}</span>
        </div>
      </header>

      {/* Center 4 - [Board] - 4 Stage */}
      <main className="my-auto py-6 sm:py-10 flex flex-col items-center w-full max-w-md">
        {/* Opponent Speech Bubble */}
        <div className="w-full mb-5 text-center min-h-[44px] flex items-center justify-center">
          <motion.div
            key={banter}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium bg-muted/60 border border-border text-foreground/90 shadow-sm"
          >
            <span className="text-primary font-bold mr-1.5">Ba Ponono:</span>
            "{banter}"
          </motion.div>
        </div>

        {/* 4 - [GRID] - 4 Composition */}
        <div className="flex items-center justify-center gap-2 sm:gap-6 w-full">
          {/* Left Giant '4' */}
          <span className="text-7xl sm:text-8xl md:text-9xl font-black text-muted-foreground/15 select-none pointer-events-none">
            4
          </span>

          {/* 3x3 Tic Tac Toe Grid */}
          <div
            className="grid grid-cols-3 gap-2 sm:gap-2.5 p-3 rounded-2xl bg-card border border-border shadow-lg"
            role="grid"
            aria-label="FinLit Tic-Tac-Toe Board"
          >
            {board.map((cell, idx) => {
              const isWinningCell = outcome.line?.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCellClick(idx)}
                  disabled={cell !== null || outcome.winner !== null || turn !== 'X'}
                  aria-label={cell ? `Square ${idx + 1} taken by ${cell}` : `Square ${idx + 1} empty`}
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl flex items-center justify-center text-2xl sm:text-3xl font-black transition-all active:scale-95 ${
                    isWinningCell
                      ? 'bg-primary text-primary-foreground shadow-md'
                      : cell
                      ? 'bg-muted/70 text-foreground border border-border'
                      : 'bg-background hover:bg-muted/40 border border-border/80'
                  }`}
                >
                  {cell === 'X' && (
                    <motion.svg
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`w-8 h-8 sm:w-10 sm:h-10 ${
                        isWinningCell ? 'stroke-primary-foreground' : 'stroke-primary'
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      strokeWidth={3.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </motion.svg>
                  )}

                  {cell === 'O' && (
                    <motion.svg
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className={`w-8 h-8 sm:w-10 sm:h-10 ${
                        isWinningCell ? 'stroke-primary-foreground' : 'stroke-foreground'
                      }`}
                      viewBox="0 0 24 24"
                      fill="none"
                      strokeWidth={3.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="9" />
                    </motion.svg>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Giant '4' */}
          <span className="text-7xl sm:text-8xl md:text-9xl font-black text-muted-foreground/15 select-none pointer-events-none">
            4
          </span>
        </div>
      </main>

      {/* Tactile Brackets Navigation Actions */}
      <footer className="w-full max-w-md flex flex-wrap items-center justify-center gap-3 text-xs sm:text-sm font-mono pt-4">
        <button
          type="button"
          onClick={handleResetGame}
          className="px-3.5 py-2 rounded-lg border border-border bg-card hover:bg-muted/70 text-foreground transition-colors active:scale-95 flex items-center gap-1.5 shadow-sm"
        >
          <span className="text-muted-foreground">[</span>
          <span>Play Again</span>
          <span className="text-muted-foreground">]</span>
        </button>

        <Link
          to="/modules"
          className="px-3.5 py-2 rounded-lg border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 transition-colors active:scale-95 flex items-center gap-1.5 shadow-sm font-semibold"
        >
          <span className="text-primary/60">[</span>
          <span>Return to Lessons</span>
          <span className="text-primary/60">]</span>
        </Link>

        <Link
          to="/"
          className="px-3.5 py-2 rounded-lg border border-border bg-card hover:bg-muted/70 text-foreground transition-colors active:scale-95 flex items-center gap-1.5 shadow-sm"
        >
          <span className="text-muted-foreground">[</span>
          <span>Go Home</span>
          <span className="text-muted-foreground">]</span>
        </Link>
      </footer>
    </div>
  );
};

export default NotFound;

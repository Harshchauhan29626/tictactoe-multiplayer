import React, { useState, useEffect, useCallback } from 'react';
import GameBoard from './GameBoard';
import Confetti from './Confetti';

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

const checkWinner = (board) => {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
};

const getWinningCombo = (board) => {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return combo;
    }
  }
  return null;
};

const getWinningComboIndex = (board) => {
  for (let i = 0; i < WINNING_COMBINATIONS.length; i++) {
    const combo = WINNING_COMBINATIONS[i];
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return i;
    }
  }
  return -1;
};

const getEmptyCells = (board) => {
  return board.reduce((acc, cell, idx) => {
    if (cell === null) acc.push(idx);
    return acc;
  }, []);
};

// ========== AI LOGIC ==========

// Easy: completely random
const aiEasy = (board, aiSym, playerSym) => {
  const empty = getEmptyCells(board);
  return empty[Math.floor(Math.random() * empty.length)];
};

// Medium: win if possible, block opponent win, otherwise random
const aiMedium = (board, aiSym, playerSym) => {
  const empty = getEmptyCells(board);

  // Try to win
  for (const idx of empty) {
    const testBoard = [...board];
    testBoard[idx] = aiSym;
    if (checkWinner(testBoard) === aiSym) return idx;
  }

  // Block opponent win
  for (const idx of empty) {
    const testBoard = [...board];
    testBoard[idx] = playerSym;
    if (checkWinner(testBoard) === playerSym) return idx;
  }

  // Take center if available
  if (board[4] === null) return 4;

  // Take a corner
  const corners = [0, 2, 6, 8].filter(i => board[i] === null);
  if (corners.length > 0) return corners[Math.floor(Math.random() * corners.length)];

  // Random remaining
  return empty[Math.floor(Math.random() * empty.length)];
};

// Hard: minimax (unbeatable)
const minimax = (board, isMaximizing, aiSym, playerSym) => {
  const winner = checkWinner(board);
  if (winner === aiSym) return 10;
  if (winner === playerSym) return -10;
  if (getEmptyCells(board).length === 0) return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (const idx of getEmptyCells(board)) {
      board[idx] = aiSym;
      const score = minimax(board, false, aiSym, playerSym);
      board[idx] = null;
      bestScore = Math.max(score, bestScore);
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (const idx of getEmptyCells(board)) {
      board[idx] = playerSym;
      const score = minimax(board, true, aiSym, playerSym);
      board[idx] = null;
      bestScore = Math.min(score, bestScore);
    }
    return bestScore;
  }
};

const aiHard = (board, aiSym, playerSym) => {
  let bestScore = -Infinity;
  let bestMove = null;
  const testBoard = [...board];

  for (const idx of getEmptyCells(testBoard)) {
    testBoard[idx] = aiSym;
    const score = minimax(testBoard, false, aiSym, playerSym);
    testBoard[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }
  return bestMove;
};

const AI_MAP = { easy: aiEasy, medium: aiMedium, hard: aiHard };
const DIFFICULTY_LABELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const DIFFICULTY_EMOJIS = { easy: '🟢', medium: '🟡', hard: '🔴' };

// ========== COMPONENT ==========

export default function AIGameRoom({ difficulty, onBack }) {
  const [board, setBoard] = useState(Array(9).fill(null));
  const [playerSymbol, setPlayerSymbol] = useState(() => Math.random() < 0.5 ? 'X' : 'O');
  const aiSymbol = playerSymbol === 'X' ? 'O' : 'X';
  const [isPlayerTurn, setIsPlayerTurn] = useState(playerSymbol === 'X'); // X always goes first
  const [winner, setWinner] = useState(null); // 'X', 'O', 'draw', or null
  const [scores, setScores] = useState({ player: 0, ai: 0, draws: 0 });
  const [aiThinking, setAiThinking] = useState(false);

  const winningCombo = winner && winner !== 'draw' ? getWinningCombo(board) : null;
  const winningComboIndex = winner && winner !== 'draw' ? getWinningComboIndex(board) : -1;
  const showConfetti = winner === playerSymbol;

  const getAIMove = AI_MAP[difficulty] || aiEasy;

  // AI move effect
  const makeAIMove = useCallback(() => {
    setAiThinking(true);
    const delay = difficulty === 'easy' ? 400 : difficulty === 'medium' ? 600 : 800;

    const timer = setTimeout(() => {
      setBoard(prevBoard => {
        if (checkWinner(prevBoard) || getEmptyCells(prevBoard).length === 0) {
          setAiThinking(false);
          return prevBoard;
        }

        const move = getAIMove(prevBoard, aiSymbol, playerSymbol);
        if (move === null || move === undefined) {
          setAiThinking(false);
          return prevBoard;
        }

        const newBoard = [...prevBoard];
        newBoard[move] = aiSymbol;

        const w = checkWinner(newBoard);
        if (w) {
          setWinner(w);
          setScores(prev => ({ ...prev, ai: prev.ai + 1 }));
        } else if (getEmptyCells(newBoard).length === 0) {
          setWinner('draw');
          setScores(prev => ({ ...prev, draws: prev.draws + 1 }));
        } else {
          setIsPlayerTurn(true);
        }

        setAiThinking(false);
        return newBoard;
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [difficulty, getAIMove, aiSymbol, playerSymbol]);

  useEffect(() => {
    if (!isPlayerTurn && !winner) {
      const cleanup = makeAIMove();
      return cleanup;
    }
  }, [isPlayerTurn, winner, makeAIMove]);

  const handleCellClick = (index) => {
    if (!isPlayerTurn || winner || board[index] !== null || aiThinking) return;

    const newBoard = [...board];
    newBoard[index] = playerSymbol;
    setBoard(newBoard);

    const w = checkWinner(newBoard);
    if (w) {
      setWinner(w);
      setScores(prev => ({ ...prev, player: prev.player + 1 }));
    } else if (getEmptyCells(newBoard).length === 0) {
      setWinner('draw');
      setScores(prev => ({ ...prev, draws: prev.draws + 1 }));
    } else {
      setIsPlayerTurn(false);
    }
  };

  const handlePlayAgain = () => {
    const newSymbol = Math.random() < 0.5 ? 'X' : 'O';
    setPlayerSymbol(newSymbol);
    setBoard(Array(9).fill(null));
    setWinner(null);
    setIsPlayerTurn(newSymbol === 'X'); // X always goes first
    setAiThinking(false);
  };

  // Status text
  let statusText = '';
  let statusClass = '';
  if (winner === 'draw') {
    statusText = "It's a Draw! 🤝";
    statusClass = 'text-draw';
  } else if (winner === playerSymbol) {
    statusText = 'You Won! 🎉';
    statusClass = 'text-win';
  } else if (winner === aiSymbol) {
    statusText = 'AI Wins! 🤖';
    statusClass = 'text-loss';
  } else if (isPlayerTurn) {
    statusText = "Your Turn 👉";
    statusClass = 'text-my-turn';
  } else {
    statusText = 'AI is thinking... 🤖';
    statusClass = 'text-their-turn';
  }

  return (
    <div className="game-room-container">
      {showConfetti && <Confetti />}
      <div className="room-header">
        <button onClick={onBack} className="btn-secondary btn-sm">
          ← Back
        </button>
        <div className="ai-difficulty-badge">
          <span className="difficulty-emoji">{DIFFICULTY_EMOJIS[difficulty]}</span>
          <span className="difficulty-label">AI: {DIFFICULTY_LABELS[difficulty]}</span>
        </div>
      </div>

      <div className="room-content">
        <div className="active-game-screen">
          <div className="matchup-header">
            <div className={`player-card ${isPlayerTurn && !winner ? 'active' : ''}`}>
              <span className={`player-symbol ${playerSymbol === 'X' ? 'text-x' : 'text-o'}`}>{playerSymbol === 'X' ? '✕' : '◯'}</span>
              <span className="player-label">You ({playerSymbol})</span>
            </div>
            <div className="vs-divider">VS</div>
            <div className={`player-card ${!isPlayerTurn && !winner ? 'active' : ''}`}>
              <span className={`player-symbol ${aiSymbol === 'X' ? 'text-x' : 'text-o'}`}>{aiSymbol === 'X' ? '✕' : '◯'}</span>
              <span className="player-label">AI ({aiSymbol})</span>
            </div>
          </div>

          <div className="scoreboard-container">
            <div className={`game-status-announcement ${statusClass}`}>
              <h3>{statusText}</h3>
            </div>
            <div className="session-scoreboard">
              <div className={`session-score-card ${playerSymbol === 'X' ? 'player-x' : 'player-o'}`}>
                <span className="score-label">YOU ({playerSymbol})</span>
                <span className="score-value">{scores.player}</span>
              </div>
              <div className="session-score-card draws">
                <span className="score-label">DRAWS</span>
                <span className="score-value">{scores.draws}</span>
              </div>
              <div className={`session-score-card ${aiSymbol === 'X' ? 'player-x' : 'player-o'}`}>
                <span className="score-label">AI ({aiSymbol})</span>
                <span className="score-value">{scores.ai}</span>
              </div>
            </div>
          </div>

          <GameBoard
            board={board}
            onCellClick={handleCellClick}
            disabled={!isPlayerTurn || !!winner || aiThinking}
            winningCombo={winningCombo}
            winningComboIndex={winningComboIndex}
            winnerSymbol={winner}
          />

          {winner && (
            <button onClick={handlePlayAgain} className="btn-primary btn-play-again">
              Play Again 🔄
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

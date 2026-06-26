import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Chess } from 'chess.js';
import ChessBoard from './ChessBoard';
import Confetti from './Confetti';
import ChessPieces from './ChessPieces';

// ================= AI EVALUATION TABLES =================
const pawnTable = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
];

const knightTable = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];

const bishopTable = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5, 10, 10,  5,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
];

const rookTable = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [5, 10, 10, 10, 10, 10, 10,  5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  5,  5,  0,  0,  0]
];

const queenTable = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,  0,  5,  5,  5,  5,  0, -5],
  [0,  0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  5,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20]
];

const kingTable = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20, 20,  0,  0,  0,  0, 20, 20],
  [20, 30, 10,  0,  0, 10, 30, 20]
];

// static evaluation
const evaluateBoard = (chess) => {
  let score = 0;
  const board = chess.board();
  
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      
      let baseValue = 0;
      let positionalValue = 0;
      
      const type = piece.type;
      const color = piece.color;
      
      if (type === 'p') {
        baseValue = 100;
        positionalValue = pawnTable[color === 'w' ? r : 7 - r][c];
      } else if (type === 'n') {
        baseValue = 320;
        positionalValue = knightTable[color === 'w' ? r : 7 - r][c];
      } else if (type === 'b') {
        baseValue = 330;
        positionalValue = bishopTable[color === 'w' ? r : 7 - r][c];
      } else if (type === 'r') {
        baseValue = 500;
        positionalValue = rookTable[color === 'w' ? r : 7 - r][c];
      } else if (type === 'q') {
        baseValue = 900;
        positionalValue = queenTable[color === 'w' ? r : 7 - r][c];
      } else if (type === 'k') {
        baseValue = 20000;
        positionalValue = kingTable[color === 'w' ? r : 7 - r][c];
      }
      
      const pieceVal = baseValue + positionalValue;
      if (color === 'w') {
        score += pieceVal;
      } else {
        score -= pieceVal;
      }
    }
  }
  return score;
};

// Alpha-Beta Minimax search
const minimax = (chess, depth, alpha, beta, isMaximizing) => {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = chess.moves({ verbose: true });
  // Move ordering: sort captures first to maximize pruning speed
  moves.sort((a, b) => {
    const aVal = a.captured ? 1 : 0;
    const bVal = b.captured ? 1 : 0;
    return bVal - aVal;
  });

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const evalVal = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      maxEval = Math.max(maxEval, evalVal);
      alpha = Math.max(alpha, evalVal);
      if (beta <= alpha) break; // Beta cut-off
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const evalVal = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      minEval = Math.min(minEval, evalVal);
      beta = Math.min(beta, evalVal);
      if (beta <= alpha) break; // Alpha cut-off
    }
    return minEval;
  }
};

// Chess AI move calculators
const getEasyMove = (chess) => {
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;
  return moves[Math.floor(Math.random() * moves.length)];
};

const getMediumMove = (chess, aiColor) => {
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  // Simple greedy: evaluate material change for next ply only
  let bestMoves = [];
  let bestScore = aiColor === 'w' ? -Infinity : Infinity;

  for (const move of moves) {
    chess.move(move);
    const score = evaluateBoard(chess);
    chess.undo();

    if (aiColor === 'w') {
      if (score > bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    } else {
      if (score < bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
};

const getHardMove = (chess, aiColor) => {
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  let bestMoves = [];
  const isWhite = aiColor === 'w';
  let bestScore = isWhite ? -Infinity : Infinity;

  // Search depth 2 plies inside minimax (depth 3 total including this loop)
  for (const move of moves) {
    chess.move(move);
    // Minimax search depth 2
    const score = minimax(chess, 2, -Infinity, Infinity, !isWhite);
    chess.undo();

    if (isWhite) {
      if (score > bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    } else {
      if (score < bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
};

// Count captured pieces from FEN
const getCapturedPieces = (fen) => {
  const fullSet = {
    w: { p: 8, r: 2, n: 2, b: 2, q: 1, k: 1 },
    b: { p: 8, r: 2, n: 2, b: 2, q: 1, k: 1 }
  };
  const currentCount = {
    w: { p: 0, r: 0, n: 0, b: 0, q: 0, k: 0 },
    b: { p: 0, r: 0, n: 0, b: 0, q: 0, k: 0 }
  };

  const piecesPart = fen.split(' ')[0];
  for (const char of piecesPart) {
    if (char === '/' || /\d/.test(char)) continue;
    const isUpper = char === char.toUpperCase();
    const color = isUpper ? 'w' : 'b';
    const type = char.toLowerCase();
    if (currentCount[color][type] !== undefined) {
      currentCount[color][type]++;
    }
  }

  const captured = { w: [], b: [] };
  const types = ['p', 'n', 'b', 'r', 'q'];
  
  for (const c of ['w', 'b']) {
    for (const t of types) {
      const diff = fullSet[c][t] - currentCount[c][t];
      for (let i = 0; i < diff; i++) {
        captured[c].push(t);
      }
    }
  }
  // captured['w'] are White pieces captured by Black.
  // captured['b'] are Black pieces captured by White.
  return captured;
};

const DIFFICULTY_LABELS = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
const DIFFICULTY_EMOJIS = { easy: '🟢', medium: '🟡', hard: '🔴' };

export default function ChessAIGameRoom({ difficulty, onBack }) {
  const [playerColor, setPlayerColor] = useState(() => Math.random() < 0.5 ? 'w' : 'b');
  const aiColor = playerColor === 'w' ? 'b' : 'w';

  // Game core state
  const [fen, setFen] = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const [history, setHistory] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  
  // Game evaluation markers
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [winner, setWinner] = useState(null); // 'w', 'b', 'draw', or null
  const [gameResultReason, setGameResultReason] = useState(''); // 'checkmate', 'stalemate', 'draw-insufficient', etc
  const [scores, setScores] = useState({ player: 0, ai: 0, draws: 0 });

  const chessRef = useRef(new Chess());

  const showConfetti = winner === playerColor;
  const isPlayerTurn = chessRef.current.turn() === playerColor;

  // Initialize/Reset Game Engine
  const resetGame = (newPlayerColor = null) => {
    const finalColor = newPlayerColor || (Math.random() < 0.5 ? 'w' : 'b');
    chessRef.current = new Chess();
    setFen(chessRef.current.fen());
    setHistory([]);
    setLastMove(null);
    setPlayerColor(finalColor);
    setWinner(null);
    setGameResultReason('');
    setIsAiThinking(false);
  };

  // Perform legal chess moves
  const makeMove = useCallback((moveObj) => {
    try {
      const chess = chessRef.current;
      const result = chess.move(moveObj);
      if (result) {
        setFen(chess.fen());
        setHistory(chess.history());
        setLastMove({ from: result.from, to: result.to });

        // Check game endings
        if (chess.isGameOver()) {
          if (chess.isCheckmate()) {
            const gameWinner = chess.turn() === 'w' ? 'b' : 'w';
            setWinner(gameWinner);
            setGameResultReason('checkmate');
            setScores(prev => {
              if (gameWinner === playerColor) return { ...prev, player: prev.player + 1 };
              return { ...prev, ai: prev.ai + 1 };
            });
          } else if (chess.isDraw()) {
            setWinner('draw');
            setScores(prev => ({ ...prev, draws: prev.draws + 1 }));
            if (chess.isStalemate()) setGameResultReason('stalemate');
            else if (chess.isThreefoldRepetition()) setGameResultReason('threefold repetition');
            else if (chess.isInsufficientMaterial()) setGameResultReason('insufficient material');
            else setGameResultReason('50-move rule');
          }
        }
        return true;
      }
    } catch (e) {
      console.warn('Invalid move attempted', e);
    }
    return false;
  }, [playerColor]);

  // AI turn response logic
  const handleAIMove = useCallback(() => {
    setIsAiThinking(true);
    const delay = difficulty === 'easy' ? 500 : difficulty === 'medium' ? 700 : 900;

    const timer = setTimeout(() => {
      const chess = chessRef.current;
      if (chess.isGameOver()) {
        setIsAiThinking(false);
        return;
      }

      let aiMove = null;
      if (difficulty === 'easy') {
        aiMove = getEasyMove(chess);
      } else if (difficulty === 'medium') {
        aiMove = getMediumMove(chess, aiColor);
      } else {
        aiMove = getHardMove(chess, aiColor);
      }

      if (aiMove) {
        makeMove({
          from: aiMove.from,
          to: aiMove.to,
          promotion: aiMove.promotion || 'q'
        });
      }
      setIsAiThinking(false);
    }, delay);

    return () => clearTimeout(timer);
  }, [difficulty, aiColor, makeMove]);

  // AI Action Trigger effect
  useEffect(() => {
    const isAiTurn = chessRef.current.turn() === aiColor;
    if (isAiTurn && !winner && !isAiThinking) {
      const cleanup = handleAIMove();
      return cleanup;
    }
  }, [fen, winner, isAiThinking, aiColor, handleAIMove]);

  const handlePlayerMove = (moveData) => {
    // Only allow move if it's the player's turn
    if (!isPlayerTurn || winner || isAiThinking) return;
    makeMove(moveData);
  };

  const handlePlayAgain = () => {
    resetGame();
  };

  const handleResign = () => {
    if (winner) return;
    setWinner(aiColor);
    setGameResultReason('resignation');
    setScores(prev => ({ ...prev, ai: prev.ai + 1 }));
  };

  // Captured pieces lists
  const captured = getCapturedPieces(fen);
  // Pieces captured by Player (are AI color pieces)
  const playerCaptures = captured[aiColor];
  // Pieces captured by AI (are Player color pieces)
  const aiCaptures = captured[playerColor];

  // Piece translation map for labels
  const pieceCharLabel = { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕' };

  // Status message block
  let statusText = '';
  let statusClass = '';

  if (winner) {
    if (winner === 'draw') {
      statusText = `Draw by ${gameResultReason}! 🤝`;
      statusClass = 'text-draw';
    } else if (winner === playerColor) {
      statusText = `Victory by ${gameResultReason}! 👑`;
      statusClass = 'text-win';
    } else {
      statusText = `AI Wins by ${gameResultReason}! 🤖`;
      statusClass = 'text-loss';
    }
  } else if (isAiThinking) {
    statusText = 'AI is calculating moves... 🤖';
    statusClass = 'text-their-turn';
  } else if (isPlayerTurn) {
    statusText = 'Your Turn 👉';
    statusClass = 'text-my-turn';
    if (chessRef.current.inCheck()) {
      statusText = '⚠️ Check! Escape the threat! ⚠️';
    }
  } else {
    statusText = 'Waiting...';
    statusClass = 'text-their-turn';
  }

  const PawnIcon = ChessPieces['p'];
  const playerColorLabel = playerColor === 'w' ? 'Blue' : 'Red';
  const aiColorLabel = aiColor === 'w' ? 'Blue' : 'Red';

  return (
    <div className="game-room-container chess-room-container">
      {showConfetti && <Confetti />}
      
      <div className="room-header chess-room-header">
        <div className="room-header-left">
          <button onClick={onBack} className="btn-secondary btn-sm">
            ← Back
          </button>
          <div className="ai-difficulty-badge">
            <span className="difficulty-emoji">{DIFFICULTY_EMOJIS[difficulty]}</span>
            <span className="difficulty-label">AI: {DIFFICULTY_LABELS[difficulty]}</span>
          </div>
        </div>

        {/* Compact Session Scoreboard */}
        <div className="compact-scoreboard">
          <span className="score-item">YOU: <strong>{scores.player}</strong></span>
          <span className="score-divider">|</span>
          <span className="score-item">DRAWS: <strong>{scores.draws}</strong></span>
          <span className="score-divider">|</span>
          <span className="score-item">AI: <strong>{scores.ai}</strong></span>
        </div>
      </div>

      <div className="room-content chess-room-content">
        <div className="chess-arena-layout">
          {/* Main Board Column */}
          <div className="chess-board-column">
            {/* Opponent (AI) Row */}
            <div className="chess-player-info-row">
              <div className="chess-player-meta">
                <div className="chess-player-avatar">
                  <PawnIcon color={aiColor} size={20} />
                </div>
                <span className={`chess-player-name ${aiColor === 'w' ? 'text-o' : 'text-x'}`}>
                  AI ({aiColorLabel} - {DIFFICULTY_LABELS[difficulty]})
                </span>
              </div>
              <div className="captured-tray">
                {aiCaptures.map((type, idx) => (
                  <span key={idx} className="captured-piece-char" title={type}>
                    {pieceCharLabel[type]}
                  </span>
                ))}
              </div>
            </div>

            {/* Chessboard */}
            <ChessBoard
              fen={fen}
              onMove={handlePlayerMove}
              myColor={playerColor}
              disabled={!isPlayerTurn || !!winner || isAiThinking}
              lastMove={lastMove}
            />

            {/* Player (You) Row */}
            <div className={`chess-player-info-row ${isPlayerTurn && !winner ? 'active' : ''}`}>
              <div className="chess-player-meta">
                <div className="chess-player-avatar">
                  <PawnIcon color={playerColor} size={20} />
                </div>
                <span className={`chess-player-name ${playerColor === 'w' ? 'text-o' : 'text-x'}`}>
                  You ({playerColorLabel})
                </span>
                {isPlayerTurn && !winner && <span className="player-turn-dot pulse"></span>}
              </div>
              <div className="captured-tray">
                {playerCaptures.map((type, idx) => (
                  <span key={idx} className="captured-piece-char" title={type}>
                    {pieceCharLabel[type]}
                  </span>
                ))}
              </div>
            </div>

            {/* Bottom Actions with Compact Status */}
            <div className="chess-action-bar-compact">
              <div className={`chess-status-text-compact ${statusClass}`}>
                {statusText}
              </div>
              <div className="action-buttons-compact">
                {!winner ? (
                  <button onClick={handleResign} className="btn-danger btn-sm">
                    🏳️ Resign
                  </button>
                ) : (
                  <button onClick={handlePlayAgain} className="btn-primary btn-sm">
                    Play Again 🔄
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Move Log Sidebar */}
          <div className="chess-sidebar-log">
            <h4>📜 Log of Moves</h4>
            <div className="move-history-list">
              {history.length === 0 ? (
                <p className="no-history-text">No moves played yet. Blue makes the first move.</p>
              ) : (
                <div className="moves-grid">
                  {Array.from({ length: Math.ceil(history.length / 2) }).map((_, stepIdx) => {
                    const moveNum = stepIdx + 1;
                    const whiteMove = history[stepIdx * 2];
                    const blackMove = history[stepIdx * 2 + 1];

                    return (
                      <div key={stepIdx} className="move-history-row">
                        <span className="move-number">{moveNum}.</span>
                        <span className="move-value white-move">{whiteMove}</span>
                        <span className="move-value black-move">{blackMove || '...'}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Chess } from 'chess.js';
import { useSocket } from '../context/SocketContext';
import ChessBoard from './ChessBoard';
import Confetti from './Confetti';
import ChessPieces from './ChessPieces';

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
  return captured;
};

export default function ChessGameRoom({ room, mySymbol, onLeave }) {
  const { socket } = useSocket();
  const PawnIcon = ChessPieces['p'];
  const isGameReady = room.players.length === 2;
  const isMyTurn = room.currentTurn === socket.id;
  const isGameOver = !!room.winner;

  const showConfetti = room.winner && room.winner === mySymbol;
  const [copied, setCopied] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

  // Setup local chess validator
  const chess = new Chess(room.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  
  // Resolve players
  const me = room.players.find(p => p.id === socket.id);
  const opponent = room.players.find(p => p.id !== socket.id);
  
  // Color configuration
  const myColorName = mySymbol === 'w' ? 'White' : 'Black';
  const oppColorSymbol = mySymbol === 'w' ? 'b' : 'w';
  const oppColorName = oppColorSymbol === 'w' ? 'White' : 'Black';

  const copyRoomCode = () => {
    navigator.clipboard.writeText(room.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLeaveClick = () => {
    setShowLeaveConfirm(true);
  };

  const confirmLeave = () => {
    setShowLeaveConfirm(false);
    onLeave();
  };

  const cancelLeave = () => {
    setShowLeaveConfirm(false);
  };

  const handlePlayerMove = (moveObj) => {
    if (!isGameReady || !isMyTurn || isGameOver) return;

    try {
      const result = chess.move(moveObj);
      if (result) {
        const nextFen = chess.fen();
        const nextHistory = chess.history();
        const gameOver = chess.isGameOver();
        let isDrawState = false;
        let winnerSym = null;

        if (gameOver) {
          if (chess.isCheckmate()) {
            // Winner is the side that didn't just have their turn (which is the player who just moved!)
            winnerSym = mySymbol;
          } else {
            isDrawState = true;
          }
        }

        socket.emit('makeMove', {
          fen: nextFen,
          history: nextHistory,
          isGameOver: gameOver,
          winnerSymbol: winnerSym,
          isDraw: isDrawState
        });
      }
    } catch (e) {
      console.warn('Multplayer Chess Move Error', e);
    }
  };

  const handlePlayAgain = () => {
    socket.emit('playAgain');
  };

  const handleResign = () => {
    if (isGameOver) return;
    
    // Resign move sends update declaring opponent the winner
    const opponentSymbol = mySymbol === 'w' ? 'b' : 'w';
    socket.emit('makeMove', {
      fen: room.fen,
      history: room.history,
      isGameOver: true,
      winnerSymbol: opponentSymbol,
      isDraw: false
    });
  };

  // Captured pieces lists
  const captured = getCapturedPieces(room.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const myCaptures = captured[oppColorSymbol]; // Pieces I captured (opponent's color)
  const oppCaptures = captured[mySymbol];        // Pieces opponent captured (my color)
  
  const pieceCharLabel = { p: '♙', n: '♘', b: '♗', r: '♖', q: '♕' };

  // Status message block
  let statusText = '';
  let statusClass = '';

  if (isGameOver) {
    if (room.winner === 'draw') {
      statusText = "Match Tied! Draw! 🤝";
      statusClass = 'text-draw';
    } else if (room.winner === mySymbol) {
      statusText = "You Win! 👑";
      statusClass = 'text-win';
    } else {
      statusText = `${opponent?.username || 'Opponent'} Wins! 💀`;
      statusClass = 'text-loss';
    }
  } else if (!isGameReady) {
    statusText = 'Waiting for opponent...';
    statusClass = 'text-their-turn';
  } else if (isMyTurn) {
    statusText = "Your Turn 👉";
    statusClass = 'text-my-turn';
    if (chess.inCheck()) {
      statusText = "⚠️ Check! Save your King! ⚠️";
    }
  } else {
    statusText = `Waiting for ${opponent?.username || 'opponent'}... 🤖`;
    statusClass = 'text-their-turn';
    if (chess.inCheck()) {
      statusText = "Opponent is in Check! ⚔️";
    }
  }

  // Find last move from history
  // In verbose history, we can't easily parse without re-stepping chess.js
  // Let's deduce lastMove visually or highlight from chess.js history
  // Actually, we can get lastMove by loading history and popping the last move
  let lastMoveObj = null;
  if (room.history && room.history.length > 0) {
    // Replay moves to find last move details
    const tempChess = new Chess();
    for (let i = 0; i < room.history.length; i++) {
      const m = tempChess.move(room.history[i]);
      if (i === room.history.length - 1 && m) {
        lastMoveObj = { from: m.from, to: m.to };
      }
    }
  }

  return (
    <div className="game-room-container chess-room-container">
      {showConfetti && <Confetti />}

      <div className="room-header chess-room-header">
        <div className="room-header-left">
          <button onClick={handleLeaveClick} className="btn-secondary btn-sm">
            ← Leave Room
          </button>
          <div className="room-code-badge" onClick={copyRoomCode} title="Click to copy code">
            <span className="label">Room:</span>
            <span className="code">{room.roomCode}</span>
            <span className="copy-icon">{copied ? '✅' : '📋'}</span>
            {copied && <span className="copied-tooltip animate-fade-in">Copied!</span>}
          </div>
        </div>

        {/* Compact Session Scoreboard */}
        {isGameReady && (
          <div className="compact-scoreboard">
            <span className="score-item">YOU: <strong>{mySymbol === 'w' ? room.scores?.w || 0 : room.scores?.b || 0}</strong></span>
            <span className="score-divider">|</span>
            <span className="score-item">DRAWS: <strong>{room.scores?.draws || 0}</strong></span>
            <span className="score-divider">|</span>
            <span className="score-item">OPPONENT: <strong>{oppColorSymbol === 'w' ? room.scores?.w || 0 : room.scores?.b || 0}</strong></span>
          </div>
        )}
      </div>

      <div className="room-content chess-room-content">
        {!isGameReady ? (
          <div className="waiting-screen">
            <div className="loader-pulse"></div>
            <h3>Waiting for Opponent</h3>
            <p>Share this room code with a friend to start playing:</p>
            <div className="share-code-box" onClick={copyRoomCode} title="Click to copy code">
              <code>{room.roomCode}</code>
              <span className="copy-text">{copied ? 'Copied to clipboard! ✅' : 'Click to copy'}</span>
            </div>
            <div className="player-slot-info">
              <div className="player-pill me">
                <span className="chess-player-avatar" style={{ marginRight: '8px', display: 'inline-flex', alignItems: 'center' }}>
                  <PawnIcon color={mySymbol || 'w'} size={20} />
                </span>
                <span className="name">You ({me?.username || 'Player 1'})</span>
              </div>
              <div className="player-pill empty">
                <span className="symbol-indicator">?</span>
                <span className="name">Waiting for Player 2...</span>
              </div>
            </div>
          </div>
        ) : (
          (() => {
            const myColorLabel = mySymbol === 'w' ? 'Blue' : 'Red';
            const oppColorLabel = oppColorSymbol === 'w' ? 'Blue' : 'Red';

            return (
              <div className="chess-arena-layout">
                {/* Main Board Column */}
                <div className="chess-board-column">
                  {/* Opponent Row */}
                  <div className="chess-player-info-row">
                    <div className="chess-player-meta">
                      <div className="chess-player-avatar">
                        <PawnIcon color={oppColorSymbol} size={20} />
                      </div>
                      <span className={`chess-player-name ${oppColorSymbol === 'w' ? 'text-o' : 'text-x'}`}>
                        {opponent?.username} ({oppColorLabel})
                      </span>
                    </div>
                    <div className="captured-tray">
                      {oppCaptures.map((type, idx) => (
                        <span key={idx} className="captured-piece-char" title={type}>
                          {pieceCharLabel[type]}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Chessboard */}
                  <ChessBoard
                    fen={room.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'}
                    onMove={handlePlayerMove}
                    myColor={mySymbol}
                    disabled={!isMyTurn || isGameOver}
                    lastMove={lastMoveObj}
                  />

                  {/* Player Row */}
                  <div className={`chess-player-info-row ${isMyTurn && !isGameOver ? 'active' : ''}`}>
                    <div className="chess-player-meta">
                      <div className="chess-player-avatar">
                        <PawnIcon color={mySymbol} size={20} />
                      </div>
                      <span className={`chess-player-name ${mySymbol === 'w' ? 'text-o' : 'text-x'}`}>
                        You ({myColorLabel})
                      </span>
                      {isMyTurn && !isGameOver && <span className="player-turn-dot pulse"></span>}
                    </div>
                    <div className="captured-tray">
                      {myCaptures.map((type, idx) => (
                        <span key={idx} className="captured-piece-char" title={type}>
                          {pieceCharLabel[type]}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Action tray with Compact Status */}
                  <div className="chess-action-bar-compact">
                    <div className={`chess-status-text-compact ${statusClass}`}>
                      {statusText}
                    </div>
                    <div className="action-buttons-compact">
                      {!isGameOver ? (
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

                {/* Sidebar Move Log */}
                <div className="chess-sidebar-log">
                  <h4>📜 Log of Moves</h4>
                  <div className="move-history-list">
                    {!room.history || room.history.length === 0 ? (
                      <p className="no-history-text">No moves played yet. Blue starts first.</p>
                    ) : (
                      <div className="moves-grid">
                        {Array.from({ length: Math.ceil(room.history.length / 2) }).map((_, stepIdx) => {
                          const moveNum = stepIdx + 1;
                          const whiteMove = room.history[stepIdx * 2];
                          const blackMove = room.history[stepIdx * 2 + 1];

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
            );
          })()
        )}
      </div>

      {/* Confirmation Modal */}
      {showLeaveConfirm && createPortal(
        <div className="custom-modal-overlay">
          <div className="custom-modal-card animate-scale-up">
            <span className="modal-warning-icon">🚪</span>
            <h4>Leave Chess Match?</h4>
            <p>Are you sure you want to leave this Cosmic Chess match? You will lose active game progress.</p>
            <div className="modal-actions">
              <button onClick={confirmLeave} className="btn-modal-confirm">
                Yes, Leave
              </button>
              <button onClick={cancelLeave} className="btn-modal-cancel">
                Cancel
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

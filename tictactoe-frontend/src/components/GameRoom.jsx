import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useSocket } from '../context/SocketContext';
import GameBoard from './GameBoard';
import ScoreBoard from './ScoreBoard';
import Confetti from './Confetti';

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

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

export default function GameRoom({ room, mySymbol, onLeave }) {
  const { socket } = useSocket();
  const isGameReady = room.players.length === 2;
  const isMyTurn = room.currentTurn === socket.id;
  const isGameOver = !!room.winner;

  const winningCombo = room.winner && room.winner !== 'draw' ? getWinningCombo(room.board) : null;
  const winningComboIndex = room.winner && room.winner !== 'draw' ? getWinningComboIndex(room.board) : -1;
  const showConfetti = room.winner && room.winner === mySymbol;

  const [copied, setCopied] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);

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

  const handleCellClick = (index) => {
    if (!isGameReady || !isMyTurn || isGameOver) return;
    socket.emit('makeMove', index);
  };

  const handlePlayAgain = () => {
    socket.emit('playAgain');
  };

  return (
    <div className="game-room-container">
      {showConfetti && <Confetti />}
      <div className="room-header">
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

      <div className="room-content">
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
                <span className="symbol-indicator text-x">✕</span>
                <span className="name">You (Player 1)</span>
              </div>
              <div className="player-pill empty">
                <span className="symbol-indicator">?</span>
                <span className="name">Waiting for Player 2...</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="active-game-screen">
            <div className="matchup-header">
              <div className={`player-card ${isMyTurn && !isGameOver ? 'active' : ''}`}>
                <span className={`player-symbol ${mySymbol === 'X' ? 'text-x' : 'text-o'}`}>
                  {mySymbol === 'X' ? '✕' : '◯'}
                </span>
                <span className="player-label">You ({mySymbol})</span>
              </div>
              <div className="vs-divider">VS</div>
              <div className={`player-card ${!isMyTurn && !isGameOver ? 'active' : ''}`}>
                <span className={`player-symbol ${mySymbol === 'X' ? 'text-o' : 'text-x'}`}>
                  {mySymbol === 'X' ? '◯' : '✕'}
                </span>
                <span className="player-label">Opponent ({mySymbol === 'X' ? 'O' : 'X'})</span>
              </div>
            </div>

            <ScoreBoard room={room} mySymbol={mySymbol} />

            <GameBoard 
              board={room.board} 
              onCellClick={handleCellClick} 
              disabled={!isMyTurn || isGameOver}
              winningCombo={winningCombo}
              winningComboIndex={winningComboIndex}
              winnerSymbol={room.winner}
            />

            {isGameOver && (
              <button onClick={handlePlayAgain} className="btn-primary btn-play-again">
                Play Again 🔄
              </button>
            )}
          </div>
        )}
      </div>

      {/* Leave Room Confirmation Modal */}
      {showLeaveConfirm && createPortal(
        <div className="custom-modal-overlay">
          <div className="custom-modal-card animate-scale-up">
            <span className="modal-warning-icon">🚪</span>
            <h4>Leave Room?</h4>
            <p>Are you sure you want to leave the room? Active match progress will be lost.</p>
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

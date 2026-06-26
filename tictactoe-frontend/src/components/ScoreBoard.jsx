import React from 'react';
import { useSocket } from '../context/SocketContext';

export default function ScoreBoard({ room, mySymbol }) {
  const { socket } = useSocket();
  const isMyTurn = room.currentTurn === socket.id;
  const isGameOver = !!room.winner;

  // Determine status message
  let statusText = '';
  let statusClass = '';

  if (room.winner === 'draw') {
    statusText = "It's a Draw!";
    statusClass = 'text-draw';
  } else if (isGameOver) {
    if (room.winner === mySymbol) {
      statusText = 'You Won the Match! 🎉';
      statusClass = 'text-win';
    } else {
      statusText = 'Opponent Wins! 💀';
      statusClass = 'text-loss';
    }
  } else {
    statusText = isMyTurn ? "It's Your Turn! 👉" : "Opponent is thinking... ⌛";
    statusClass = isMyTurn ? 'text-my-turn' : 'text-their-turn';
  }

  // Resolve scores relative to current user's symbol
  const scores = room.scores || { X: 0, O: 0, draws: 0 };
  const playerSymbol = mySymbol || 'X';
  const opponentSymbol = playerSymbol === 'X' ? 'O' : 'X';

  const playerScore = scores[playerSymbol] || 0;
  const opponentScore = scores[opponentSymbol] || 0;
  const drawScore = scores.draws || 0;

  return (
    <div className="scoreboard-container">
      <div className={`game-status-announcement ${statusClass}`}>
        <h3>{statusText}</h3>
      </div>

      <div className="session-scoreboard">
        <div className={`session-score-card player-${playerSymbol.toLowerCase()}`}>
          <span className="score-label">You ({playerSymbol})</span>
          <span className="score-value">{playerScore}</span>
        </div>
        <div className="session-score-card draws">
          <span className="score-label">Draws</span>
          <span className="score-value">{drawScore}</span>
        </div>
        <div className={`session-score-card player-${opponentSymbol.toLowerCase()}`}>
          <span className="score-label">Opponent ({opponentSymbol})</span>
          <span className="score-value">{opponentScore}</span>
        </div>
      </div>
    </div>
  );
}

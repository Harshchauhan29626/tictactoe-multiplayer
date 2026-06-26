import React from 'react';

export default function GameBoard({ board, onCellClick, disabled, winningCombo, winningComboIndex, winnerSymbol }) {
  return (
    <div className="game-board-wrapper">
      <div className="game-board">
        {board.map((cell, index) => {
          const isWinningCell = winningCombo && winningCombo.includes(index);
          return (
            <button
              key={index}
              className={`board-cell ${cell ? 'filled' : ''} ${
                cell === 'X' ? 'cell-x' : cell === 'O' ? 'cell-o' : ''
              } ${isWinningCell ? 'winning-cell' : ''}`}
              onClick={() => onCellClick(index)}
              disabled={disabled || cell !== null}
            >
              {cell === 'X' && (
                <svg className="svg-symbol svg-x" viewBox="0 0 50 50">
                  <line x1="13" y1="13" x2="37" y2="37" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
                  <line x1="37" y1="13" x2="13" y2="37" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
                </svg>
              )}
              {cell === 'O' && (
                <svg className="svg-symbol svg-o" viewBox="0 0 50 50">
                  <circle cx="25" cy="25" r="13.5" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" fill="none" />
                </svg>
              )}
            </button>
          );
        })}
      </div>
      {winningComboIndex !== undefined && winningComboIndex !== -1 && (
        <div className={`winning-strike-line combo-${winningComboIndex} symbol-${winnerSymbol?.toLowerCase()}`} />
      )}
    </div>
  );
}

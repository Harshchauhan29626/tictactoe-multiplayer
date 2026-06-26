import React, { useState } from 'react';
import { Chess } from 'chess.js';
import ChessPieces from './ChessPieces';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

export default function ChessBoard({ fen, onMove, myColor = 'w', disabled = false, lastMove = null }) {
  const chess = new Chess(fen);
  const board = chess.board(); // 2D array of squares
  
  const isFlipped = myColor === 'b';
  const displayRanks = isFlipped ? [...RANKS].reverse() : RANKS;
  const displayFiles = isFlipped ? [...FILES].reverse() : FILES;

  const [selectedSquare, setSelectedSquare] = useState(null);
  const [possibleMoves, setPossibleMoves] = useState([]);
  const [promotionPending, setPromotionPending] = useState(null); // { from, to }

  // Get active check position if in check
  const inCheckSquare = chess.inCheck() ? (() => {
    // Find king of active color
    const activeColor = chess.turn();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (piece && piece.type === 'k' && piece.color === activeColor) {
          return piece.square;
        }
      }
    }
    return null;
  })() : null;


  const handleSquareClick = (squareName) => {
    if (disabled || promotionPending) return;

    const piece = chess.get(squareName);
    const activeTurn = chess.turn();

    // If a piece is already selected
    if (selectedSquare) {
      // If clicking same square, deselect
      if (selectedSquare === squareName) {
        setSelectedSquare(null);
        setPossibleMoves([]);
        return;
      }

      // Check if clicked square is a possible move
      const targetMove = possibleMoves.find(m => m.to === squareName);

      if (targetMove) {
        const isPromotion = targetMove.flags.includes('p');
        
        if (isPromotion) {
          setPromotionPending({ from: selectedSquare, to: squareName });
        } else {
          onMove({ from: selectedSquare, to: squareName });
          setSelectedSquare(null);
          setPossibleMoves([]);
        }
        return;
      }
    }

    // Select piece if it belongs to current player turn
    if (piece && piece.color === activeTurn) {
      // Check color authorization in multiplayer
      if (myColor && piece.color !== myColor) {
        return;
      }

      setSelectedSquare(squareName);
      const moves = chess.moves({ square: squareName, verbose: true });
      setPossibleMoves(moves);
    } else {
      setSelectedSquare(null);
      setPossibleMoves([]);
    }
  };

  const handlePromotionSelect = (pieceType) => {
    if (promotionPending) {
      onMove({
        from: promotionPending.from,
        to: promotionPending.to,
        promotion: pieceType
      });
      setPromotionPending(null);
      setSelectedSquare(null);
      setPossibleMoves([]);
    }
  };

  // Build grid
  return (
    <div className="chess-board-wrapper">
      <div className="chess-board">
        {displayRanks.map((rank, rankIdx) => {
          // In standard chess.js board representation:
          // rankIdx matches ranks index if not flipped, but we map grid ranks directly
          const actualRankIdx = isFlipped ? 7 - rankIdx : rankIdx;

          return (
            <div key={rank} className="chess-board-row">
              {displayFiles.map((file, fileIdx) => {
                const actualFileIdx = isFlipped ? 7 - fileIdx : fileIdx;
                const squareName = `${file}${rank}`;
                
                // Get piece from chess.js model
                const piece = board[actualRankIdx][actualFileIdx];

                const isDark = (actualRankIdx + actualFileIdx) % 2 === 1;
                const isSelected = selectedSquare === squareName;
                const isHighlightedMove = possibleMoves.some(m => m.to === squareName);
                const isCapture = isHighlightedMove && piece !== null;
                const isLastMove = lastMove && (lastMove.from === squareName || lastMove.to === squareName);
                const isKingInCheck = inCheckSquare === squareName;

                // Square CSS classes
                let squareClass = `chess-square ${isDark ? 'dark-square' : 'light-square'}`;
                if (isSelected) squareClass += ' selected';
                if (isHighlightedMove) squareClass += ' highlight-move';
                if (isCapture) squareClass += ' highlight-capture';
                if (isLastMove) squareClass += ' last-move';
                if (isKingInCheck) squareClass += ' king-check-pulse';

                const PieceComponent = piece ? ChessPieces[piece.type] : null;

                return (
                  <div
                    key={squareName}
                    className={squareClass}
                    onClick={() => handleSquareClick(squareName)}
                  >
                    {/* Render coordinate labels on edges */}
                    {fileIdx === 0 && (
                      <span className="coord-label coord-rank">{rank}</span>
                    )}
                    {rankIdx === 7 && (
                      <span className="coord-label coord-file">{file}</span>
                    )}

                    {/* Move indicator dots */}
                    {isHighlightedMove && !isCapture && (
                      <div className="move-dot-indicator"></div>
                    )}
                    {isHighlightedMove && isCapture && (
                      <div className="capture-ring-indicator"></div>
                    )}

                    {/* Chess Piece */}
                    {PieceComponent && (
                      <div className="chess-piece-container animate-fade-in">
                        <PieceComponent color={piece.color} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Promotion Selection Overlay */}
      {promotionPending && (
        <div className="promotion-overlay animate-fade-in">
          <div className="promotion-panel animate-scale-up">
            <h4>Select Promotion</h4>
            <div className="promotion-options">
              {['q', 'r', 'b', 'n'].map(type => {
                const PieceComp = ChessPieces[type];
                return (
                  <button
                    key={type}
                    className="btn-promotion-option"
                    onClick={() => handlePromotionSelect(type)}
                  >
                    <PieceComp color={chess.turn()} size={55} />
                    <span className="promotion-label">
                      {type === 'q' ? 'Queen' : type === 'r' ? 'Rook' : type === 'b' ? 'Bishop' : 'Knight'}
                    </span>
                  </button>
                );
              })}
            </div>
            <button className="btn-secondary btn-sm" onClick={() => setPromotionPending(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

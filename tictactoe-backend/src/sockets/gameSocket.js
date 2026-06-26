// In-memory store for game rooms
const rooms = new Map();

// Generate a random 5-character uppercase room code
const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ01233456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

// Winning combinations for 3x3 Tic-Tac-Toe
const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Helper: Check if a player has won
const checkWinner = (board) => {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a]; // Returns 'X' or 'O'
    }
  }
  return null;
};

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);
    let currentRoomCode = null;

    // Helper: Leave current room
    const handleLeaveRoom = () => {
      if (!currentRoomCode) return;
      
      const room = rooms.get(currentRoomCode);
      if (room) {
        room.players = room.players.filter(p => p.id !== socket.id);
        socket.to(currentRoomCode).emit('opponentDisconnected');
        
        if (room.players.length === 0) {
          rooms.delete(currentRoomCode);
          console.log(`Room ${currentRoomCode} deleted because it is empty.`);
        } else {
          // Reset room state for remaining player
          const type = room.gameType || 'tictactoe';
          room.winner = null;
          room.currentTurn = room.players[0].id;
          if (type === 'chess') {
            room.fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
            room.history = [];
            room.scores = { w: 0, b: 0, draws: 0 };
          } else {
            room.board = Array(9).fill(null);
            room.scores = { X: 0, O: 0, draws: 0 };
          }
          io.to(currentRoomCode).emit('roomUpdated', room);
        }
      }
      
      socket.leave(currentRoomCode);
      currentRoomCode = null;
    };

    // 1. Create Room Event
    socket.on('createRoom', ({ username, gameType } = {}) => {
      handleLeaveRoom();

      const type = gameType === 'chess' ? 'chess' : 'tictactoe';
      const roomCode = generateRoomCode();
      const symbol = type === 'chess' ? 'w' : 'X';
      const defaultUser = type === 'chess' ? 'White' : 'Guest X';

      const newRoom = {
        roomCode,
        gameType: type,
        players: [{ id: socket.id, symbol, username: username || defaultUser }],
        board: type === 'chess' ? null : Array(9).fill(null),
        fen: type === 'chess' ? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' : null,
        history: type === 'chess' ? [] : null,
        currentTurn: socket.id,
        winner: null,
        scores: type === 'chess' ? { w: 0, b: 0, draws: 0 } : { X: 0, O: 0, draws: 0 }
      };

      rooms.set(roomCode, newRoom);
      currentRoomCode = roomCode;
      socket.join(roomCode);
      
      console.log(`Room created: ${roomCode} (${type}) by client: ${socket.id} (user: ${username || defaultUser})`);
      socket.emit('roomJoined', { room: newRoom, mySymbol: symbol });
    });

    // 2. Join Room Event
    socket.on('joinRoom', ({ roomCode, username } = {}) => {
      if (!roomCode) {
        socket.emit('error', 'Room code is required.');
        return;
      }
      const formattedCode = roomCode.trim().toUpperCase();
      const room = rooms.get(formattedCode);

      if (!room) {
        socket.emit('error', 'Room not found. Please check the code.');
        return;
      }

      if (room.players.length >= 2) {
        socket.emit('error', 'This room is already full.');
        return;
      }

      handleLeaveRoom();

      const type = room.gameType || 'tictactoe';
      const symbol = type === 'chess' ? 'b' : 'O';
      const defaultUser = type === 'chess' ? 'Black' : 'Guest O';

      room.players.push({ id: socket.id, symbol, username: username || defaultUser });
      currentRoomCode = formattedCode;
      socket.join(formattedCode);

      if (!room.scores) {
        room.scores = type === 'chess' ? { w: 0, b: 0, draws: 0 } : { X: 0, O: 0, draws: 0 };
      }

      console.log(`Client ${socket.id} joined room ${formattedCode} (${type}) (user: ${username || defaultUser})`);
      socket.emit('roomJoined', { room, mySymbol: symbol });
      io.to(formattedCode).emit('roomUpdated', room);
    });

    // 3. Make Move Event
    socket.on('makeMove', (moveData) => {
      if (!currentRoomCode) return;

      const room = rooms.get(currentRoomCode);
      if (!room) return;

      // Validation check: Active turn?
      if (room.currentTurn !== socket.id) {
        socket.emit('error', "It is not your turn!");
        return;
      }

      // Validation check: no winner yet?
      if (room.winner) {
        return;
      }

      const type = room.gameType || 'tictactoe';

      if (type === 'chess') {
        if (!moveData || typeof moveData !== 'object') return;

        room.fen = moveData.fen;
        if (moveData.history) room.history = moveData.history;

        if (moveData.isGameOver) {
          if (moveData.isDraw) {
            room.winner = 'draw';
            room.scores.draws++;
          } else {
            room.winner = moveData.winnerSymbol; // 'w' or 'b'
            room.scores[moveData.winnerSymbol]++;
          }
        } else {
          // Toggle turn to opponent
          const opponent = room.players.find(p => p.id !== socket.id);
          if (opponent) {
            room.currentTurn = opponent.id;
          }
        }
      } else {
        const index = moveData;
        if (room.board[index] !== null) return;

        const player = room.players.find(p => p.id === socket.id);
        if (!player) return;

        room.board[index] = player.symbol;

        const winnerSymbol = checkWinner(room.board);
        if (winnerSymbol) {
          room.winner = winnerSymbol;
          room.scores[winnerSymbol]++;
        } else if (room.board.every(cell => cell !== null)) {
          room.winner = 'draw';
          room.scores.draws++;
        } else {
          const opponent = room.players.find(p => p.id !== socket.id);
          if (opponent) {
            room.currentTurn = opponent.id;
          }
        }
      }

      // If game ends, record result
      if (room.winner) {
        const isChess = type === 'chess';
        const playerXSym = isChess ? 'w' : 'X';
        const playerOSym = isChess ? 'b' : 'O';

        const playerX = room.players.find(p => p.symbol === playerXSym);
        const playerO = room.players.find(p => p.symbol === playerOSym);
        
        const isDraw = room.winner === 'draw';
        const winnerPlayer = isDraw ? null : (room.winner === playerXSym ? playerX : playerO);

        // Record matching outcome asynchronously
        const { recordMatchResult } = require('../controllers/statsController');
        recordMatchResult(
          currentRoomCode,
          playerX?.username,
          playerO?.username,
          winnerPlayer?.username,
          isDraw
        ).catch(err => console.error('Failed to record match result:', err));
      }

      // Sync room state with all players in the room
      io.to(currentRoomCode).emit('roomUpdated', room);
    });

    // 4. Play Again (Reset game) Event
    socket.on('playAgain', () => {
      if (!currentRoomCode) return;

      const room = rooms.get(currentRoomCode);
      if (!room) return;

      const type = room.gameType || 'tictactoe';

      if (type === 'chess') {
        room.fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
        room.history = [];
        room.winner = null;

        // Swap colors
        if (room.players.length === 2) {
          const p0 = room.players[0];
          const p1 = room.players[1];
          const tempSymbol = p0.symbol;
          p0.symbol = p1.symbol;
          p1.symbol = tempSymbol;

          // White always starts
          const whitePlayer = room.players.find(p => p.symbol === 'w');
          room.currentTurn = whitePlayer ? whitePlayer.id : room.players[0].id;
        } else {
          room.currentTurn = room.players[0].id;
        }
      } else {
        if (room.players.length === 2) {
          const p0 = room.players[0];
          const p1 = room.players[1];
          const tempSymbol = p0.symbol;
          p0.symbol = p1.symbol;
          p1.symbol = tempSymbol;

          // X always starts
          const xPlayer = room.players.find(p => p.symbol === 'X');
          room.currentTurn = xPlayer ? xPlayer.id : room.players[0].id;
        } else {
          room.currentTurn = room.players[0].id;
        }
        room.board = Array(9).fill(null);
        room.winner = null;
      }

      io.to(currentRoomCode).emit('roomUpdated', room);
    });

    // 5. Leave Room explicitly
    socket.on('leaveRoom', () => {
      console.log(`Client ${socket.id} explicitly left room ${currentRoomCode}`);
      handleLeaveRoom();
    });

    // 6. Client Disconnect Event
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);
      handleLeaveRoom();
    });
  });
};

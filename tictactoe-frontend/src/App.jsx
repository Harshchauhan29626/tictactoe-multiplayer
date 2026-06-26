import React, { useState, useEffect, useCallback } from 'react';
import { useSocket } from './context/SocketContext';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';
import './App.css';

const API_BASE = 'http://localhost:5000/api';

function App() {
  const { socket, isConnected } = useSocket();
  
  // Auth State (load from localStorage for session persistence)
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('arcade_user');
    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      console.error('Error parsing saved user session', e);
      return null;
    }
  });
  
  // Lobby / Gameplay States
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [room, setRoom] = useState(null);
  const [mySymbol, setMySymbol] = useState(null);
  
  // Global Notification / Error States
  const [errorMessage, setErrorMessage] = useState('');
  const [toast, setToast] = useState(null); // { message: '', type: 'success' | 'error' | 'info' }
  const [leaderboard, setLeaderboard] = useState([]);
  const [myStats, setMyStats] = useState(null);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
  }, []);

  // Auto-dismiss toast notifications
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sync legacy error messages with the unified toast system
  useEffect(() => {
    if (errorMessage) {
      showToast(errorMessage, 'error');
      setErrorMessage('');
    }
  }, [errorMessage, showToast]);

  // Handle socket events for real-time play
  useEffect(() => {
    if (!socket) return;

    socket.on('roomJoined', ({ room, mySymbol }) => {
      setRoom(room);
      setMySymbol(mySymbol);
      setRoomCodeInput('');
      if (mySymbol === 'X') {
        showToast(`Private room ${room.roomCode} created! Code copied.`, 'success');
        navigator.clipboard.writeText(room.roomCode).catch(() => {});
      } else {
        showToast(`Joined room ${room.roomCode} successfully!`, 'success');
      }
    });

    socket.on('roomUpdated', (updatedRoom) => {
      setRoom((prevRoom) => {
        // Detect opponent joining
        if (prevRoom && prevRoom.players.length === 1 && updatedRoom.players.length === 2) {
          const opponent = updatedRoom.players.find(p => p.id !== socket.id);
          if (opponent) {
            showToast(`${opponent.username} has joined the match! ⚔️`, 'success');
          }
        }
        return updatedRoom;
      });
    });

    socket.on('opponentDisconnected', () => {
      showToast('Opponent disconnected. Room reset.', 'info');
    });

    socket.on('error', (message) => {
      showToast(message, 'error');
    });

    return () => {
      socket.off('roomJoined');
      socket.off('roomUpdated');
      socket.off('opponentDisconnected');
      socket.off('error');
    };
  }, [socket, showToast]);

  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/stats/leaderboard`);
      const data = await res.json();
      if (data.leaderboard) {
        setLeaderboard(data.leaderboard);
      }
    } catch (err) {
      console.warn('Leaderboard fetch failed. DB might be offline.', err.message);
    }
  }, []);

  const fetchMyStats = useCallback(async () => {
    if (!user || !user.token) return;
    try {
      const res = await fetch(`${API_BASE}/stats/me`, {
        headers: { 'Authorization': `Bearer ${user.token}` }
      });
      const data = await res.json();
      if (!data.error) {
        setMyStats(data);
      }
    } catch (err) {
      console.warn('Personal stats fetch failed.', err.message);
    }
  }, [user]);

  const fetchStatsAndLeaderboard = useCallback(() => {
    fetchLeaderboard();
    if (user) {
      fetchMyStats();
    }
  }, [fetchLeaderboard, fetchMyStats, user]);

  // Fetch stats and leaderboard when user changes
  useEffect(() => {
    fetchStatsAndLeaderboard();
  }, [fetchStatsAndLeaderboard]);

  // Auth Action Handlers
  const handleLoginSuccess = (userData) => {
    setUser(userData);
    localStorage.setItem('arcade_user', JSON.stringify(userData));
    setErrorMessage('');
  };

  const handleLogout = () => {
    // Leave socket room if in one
    if (socket && room) {
      socket.emit('leaveRoom');
    }
    setUser(null);
    setMyStats(null);
    setRoom(null);
    setMySymbol(null);
    setErrorMessage('');
    setRoomCodeInput('');
    localStorage.removeItem('arcade_user');
  };

  // Game Room Action Handlers
  const handleCreateRoom = (gameType = 'tictactoe') => {
    if (!isConnected || !user) {
      setErrorMessage('Socket connection offline. Cannot create match.');
      return;
    }
    socket.emit('createRoom', { username: user.username, gameType });
  };

  const handleJoinRoom = (e) => {
    e.preventDefault();
    if (!roomCodeInput.trim() || !isConnected || !user) {
      setErrorMessage('Socket offline or code empty.');
      return;
    }
    socket.emit('joinRoom', { roomCode: roomCodeInput, username: user.username });
  };

  const handleLeaveRoom = () => {
    if (!socket) return;
    socket.emit('leaveRoom');
    setRoom(null);
    setMySymbol(null);
    setErrorMessage('');
    setRoomCodeInput('');
    // Refresh stats when exiting a match
    fetchStatsAndLeaderboard();
  };

  return (
    <div className="arcade-app-root">
      {/* Unified Toast Notification */}
      {toast && (
        <div className={`app-toast-fixed toast-${toast.type}`}>
          <span className="toast-icon">
            {toast.type === 'error' ? '⚠️' : toast.type === 'success' ? '✅' : 'ℹ️'}
          </span>
          <span className="toast-text">{toast.message}</span>
          <button onClick={() => setToast(null)} className="btn-close-toast">×</button>
        </div>
      )}

      {!user ? (
        <AuthPage onLoginSuccess={handleLoginSuccess} />
      ) : (
        <Dashboard
          user={user}
          myStats={myStats}
          leaderboard={leaderboard}
          isConnected={isConnected}
          socket={socket}
          room={room}
          mySymbol={mySymbol}
          roomCodeInput={roomCodeInput}
          setRoomCodeInput={setRoomCodeInput}
          handleCreateRoom={handleCreateRoom}
          handleJoinRoom={handleJoinRoom}
          handleLeaveRoom={handleLeaveRoom}
          handleLogout={handleLogout}
          fetchStatsAndLeaderboard={fetchStatsAndLeaderboard}
        />
      )}
    </div>
  );
}

export default App;

import React, { useState, useEffect } from 'react';
import GameRoom from './GameRoom';
import AIGameRoom from './AIGameRoom';
import ChessGameRoom from './ChessGameRoom';
import ChessAIGameRoom from './ChessAIGameRoom';

export default function Dashboard({
  user,
  myStats,
  leaderboard,
  isConnected,
  room,
  mySymbol,
  roomCodeInput,
  setRoomCodeInput,
  handleCreateRoom,
  handleJoinRoom,
  handleLeaveRoom,
  handleLogout,
  fetchStatsAndLeaderboard
}) {
  const [currentTab, setCurrentTab] = useState('home'); // 'home', 'games', 'leaderboard'
  const [activeGame, setActiveGame] = useState(null); // null or 'tictactoe'
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [gameMode, setGameMode] = useState(null); // null, 'select', 'multiplayer', 'ai'
  const [aiDifficulty, setAiDifficulty] = useState(null); // 'easy', 'medium', 'hard'

  // Sync activeGame with room status: if player is in a room, force activeGame based on gameType
  useEffect(() => {
    if (room) {
      setActiveGame(room.gameType || 'tictactoe');
      setGameMode('multiplayer');
    }
  }, [room]);

  // Refresh stats when mounting dashboard or switching tabs
  useEffect(() => {
    fetchStatsAndLeaderboard();
  }, [currentTab, activeGame, fetchStatsAndLeaderboard]);

  const totalMatches = myStats ? (myStats.wins + myStats.losses + myStats.draws) : 0;
  const winRate = totalMatches > 0 ? Math.round((myStats.wins / totalMatches) * 100) : 0;

  const navigateToTab = (tab) => {
    setCurrentTab(tab);
    setActiveGame(null);
    setGameMode(null);
    setAiDifficulty(null);
    if (room && handleLeaveRoom) {
      handleLeaveRoom();
    }
  };

  const handleLaunchGame = (gameId) => {
    if (gameId === 'tictactoe' || gameId === 'chess') {
      setActiveGame(gameId);
      setGameMode('select');
      setCurrentTab('games');
    }
  };

  const handleSelectMultiplayer = () => {
    setGameMode('multiplayer');
  };

  const handleSelectAI = () => {
    setGameMode('ai');
  };

  const handleSelectDifficulty = (diff) => {
    setAiDifficulty(diff);
  };

  const handleBackToCatalog = () => {
    setActiveGame(null);
    setGameMode(null);
    setAiDifficulty(null);
    if (room && handleLeaveRoom) {
      handleLeaveRoom();
    }
  };

  const handleBackToModeSelect = () => {
    setGameMode('select');
    setAiDifficulty(null);
  };

  return (
    <div className="dashboard-layout">
      {/* Sidebar Navigation */}
      <aside className={`dashboard-sidebar ${isSidebarOpen ? 'open' : 'collapsed'}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <div className="xo-logo-container">
              <svg className="svg-logo svg-x-logo" viewBox="0 0 50 50">
                <line x1="12" y1="12" x2="38" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                <line x1="38" y1="12" x2="12" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
              </svg>
              <svg className="svg-logo svg-o-logo" viewBox="0 0 50 50">
                <circle cx="25" cy="25" r="13" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" fill="none" />
              </svg>
            </div>
          </div>
          <span className="brand-text">ArcadeX</span>
        </div>

        <nav className="sidebar-nav">
          <button
            onClick={() => navigateToTab('home')}
            className={`nav-item ${currentTab === 'home' ? 'active' : ''}`}
          >
            <span className="nav-icon">🏠</span>
            <span className="nav-label">Dashboard</span>
          </button>
          <button
            onClick={() => navigateToTab('games')}
            className={`nav-item ${currentTab === 'games' ? 'active' : ''}`}
          >
            <span className="nav-icon">🎮</span>
            <span className="nav-label">Game Hub</span>
          </button>
          <button
            onClick={() => navigateToTab('leaderboard')}
            className={`nav-item ${currentTab === 'leaderboard' ? 'active' : ''}`}
          >
            <span className="nav-icon">🏆</span>
            <span className="nav-label">Leaderboard</span>
          </button>
        </nav>

        {/* User Card */}
        <div className="sidebar-footer">
          <div className="user-profile-badge">
            <div className="avatar-circle">
              {user?.username?.substring(0, 2).toUpperCase()}
            </div>
            <div className="user-info">
              <span className="user-name">{user?.username}</span>
              <span className="user-status">Online</span>
            </div>
          </div>
          <button onClick={handleLogout} className="btn-logout" title="Log Out">
            <span className="logout-icon">🚪</span>
            <span className="logout-label">Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="dashboard-main">
        {/* Top Header */}
        <header className="dashboard-header">
          <div className="header-left">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="btn-sidebar-toggle"
              aria-label="Toggle Sidebar"
            >
              ☰
            </button>
            <h2 className="page-title">
              {activeGame === 'tictactoe'
                ? 'Tic-Tac-Toe Arena'
                : activeGame === 'chess'
                ? 'Cosmic Chess Arena'
                : currentTab === 'home'
                ? 'Welcome Arena'
                : currentTab === 'games'
                ? 'Game Hub'
                : 'Leaderboard Rankings'}
            </h2>
          </div>

          <div className="header-right">
            <div className={`connection-status ${isConnected ? 'live' : 'offline'}`}>
              <span className="status-indicator"></span>
              {isConnected ? 'Server Live' : 'Reconnecting...'}
            </div>
          </div>
        </header>

        {/* Content Container */}
        <div className="dashboard-content animate-fade-in">
          {activeGame ? (
            /* ACTIVE GAME AREA (TIC-TAC-TOE OR CHESS) */
            activeGame === 'chess' ? (
              /* COSMIC CHESS AREA */
              gameMode === 'multiplayer' && room ? (
                <ChessGameRoom room={room} mySymbol={mySymbol} onLeave={handleLeaveRoom} />
              ) : gameMode === 'ai' && aiDifficulty ? (
                <ChessAIGameRoom difficulty={aiDifficulty} onBack={handleBackToModeSelect} />
              ) : gameMode === 'ai' ? (
                /* DIFFICULTY PICKER */
                <div className="game-launcher-lobby-view animate-scale-up">
                  <div className="lobby-back-bar">
                    <button onClick={handleBackToModeSelect} className="btn-back">
                      ← Back to Mode Selection
                    </button>
                  </div>
                  <div className="difficulty-picker">
                    <h3 className="picker-title">Choose AI Difficulty</h3>
                    <p className="picker-subtitle">Select how tough you want the chess AI opponent to be.</p>
                    <div className="difficulty-grid">
                      <button className="difficulty-card easy-card" onClick={() => handleSelectDifficulty('easy')}>
                        <span className="diff-emoji">🟢</span>
                        <h4>Easy</h4>
                        <p>Makes random moves. Good for learning how piece moves work.</p>
                      </button>
                      <button className="difficulty-card medium-card" onClick={() => handleSelectDifficulty('medium')}>
                        <span className="diff-emoji">🟡</span>
                        <h4>Medium</h4>
                        <p>Strategic. Capitalizes on captures and simple setups.</p>
                      </button>
                      <button className="difficulty-card hard-card" onClick={() => handleSelectDifficulty('hard')}>
                        <span className="diff-emoji">🔴</span>
                        <h4>Hard</h4>
                        <p>Advanced. 3-ply Minimax algorithm with positional search tables.</p>
                      </button>
                    </div>
                  </div>
                </div>
              ) : gameMode === 'multiplayer' ? (
                /* MULTIPLAYER LOBBY */
                <div className="game-launcher-lobby-view animate-scale-up">
                  <div className="lobby-back-bar">
                    <button onClick={handleBackToModeSelect} className="btn-back">
                      ← Back to Mode Selection
                    </button>
                  </div>
                  <div className="lobby-split-grid">
                    <div className="lobby-info-column">
                      <div className="game-badge-large chess-badge-large">
                        👑
                      </div>
                      <h3>Cosmic Chess Live</h3>
                      <p>
                        Challenge players online to real-time space chess battles. Host custom private match lobbies, copy/invite friends with room codes, or join existing matches.
                      </p>
                      <div className="game-rules-card">
                        <h5>Chess Rules:</h5>
                        <ul>
                          <li>Standard FIDE rules (including castling, pawn promotions, checks).</li>
                          <li>Turn switches alternate. Drag-and-drop or select and click target cells to make moves.</li>
                          <li>Match statistics are automatically tracked to your global profile rating.</li>
                        </ul>
                      </div>
                    </div>
                    <div className="lobby-actions-column">
                      <div className="action-card">
                        <h4>Create New Match</h4>
                        <p>Generate a private secure Chess lobby and obtain room invite code.</p>
                        <button
                          onClick={() => handleCreateRoom(activeGame)}
                          disabled={!isConnected}
                          className="btn-launch-primary"
                        >
                          Create Chess Room
                        </button>
                      </div>
                      <div className="action-card">
                        <h4>Join Chess Match</h4>
                        <p>Enter 5-digit room code to connect directly to the opponent.</p>
                        <form onSubmit={handleJoinRoom} className="dashboard-join-form">
                          <input
                            type="text"
                            placeholder="ENTER CODE"
                            value={roomCodeInput}
                            onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                            maxLength={5}
                            className="input-dashboard-code"
                          />
                          <button
                            type="submit"
                            disabled={!isConnected || !roomCodeInput.trim()}
                            className="btn-launch-accent"
                          >
                            Connect Match
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* MODE SELECTION SCREEN */
                <div className="game-launcher-lobby-view animate-scale-up">
                  <div className="lobby-back-bar">
                    <button onClick={handleBackToCatalog} className="btn-back">
                      ← Back to Catalog
                    </button>
                  </div>
                  <div className="mode-select-container">
                    <h3 className="picker-title">Cosmic Chess Mode</h3>
                    <p className="picker-subtitle">Select your battle arena.</p>
                    <div className="mode-select-grid">
                      <button className="mode-card multiplayer-card" onClick={handleSelectMultiplayer}>
                        <span className="mode-icon">👥</span>
                        <h4>Multiplayer</h4>
                        <p>Create or join private room and battle against live opponents online.</p>
                        <span className="mode-tag online-tag">ONLINE</span>
                      </button>
                      <button className="mode-card ai-card" onClick={handleSelectAI}>
                        <span className="mode-icon">🤖</span>
                        <h4>Play vs AI</h4>
                        <p>Challenge the chess engine from Easy to Hard difficulty levels.</p>
                        <span className="mode-tag ai-tag">OFFLINE</span>
                      </button>
                    </div>
                  </div>
                </div>
              )
            ) : (
              /* ACTIVE TIC-TAC-TOE AREA */
              gameMode === 'multiplayer' && room ? (
                <GameRoom room={room} mySymbol={mySymbol} onLeave={handleLeaveRoom} />
              ) : gameMode === 'ai' && aiDifficulty ? (
                <AIGameRoom difficulty={aiDifficulty} onBack={handleBackToModeSelect} />
              ) : gameMode === 'ai' ? (
                /* DIFFICULTY PICKER */
                <div className="game-launcher-lobby-view animate-scale-up">
                  <div className="lobby-back-bar">
                    <button onClick={handleBackToModeSelect} className="btn-back">
                      ← Back to Mode Selection
                    </button>
                  </div>
                  <div className="difficulty-picker">
                    <h3 className="picker-title">Choose Difficulty</h3>
                    <p className="picker-subtitle">Select how tough you want the AI opponent to be.</p>
                    <div className="difficulty-grid">
                      <button className="difficulty-card easy-card" onClick={() => handleSelectDifficulty('easy')}>
                        <span className="diff-emoji">🟢</span>
                        <h4>Easy</h4>
                        <p>Random moves. Perfect for learning the basics.</p>
                      </button>
                      <button className="difficulty-card medium-card" onClick={() => handleSelectDifficulty('medium')}>
                        <span className="diff-emoji">🟡</span>
                        <h4>Medium</h4>
                        <p>Strategic AI. Blocks wins and seizes opportunities.</p>
                      </button>
                      <button className="difficulty-card hard-card" onClick={() => handleSelectDifficulty('hard')}>
                        <span className="diff-emoji">🔴</span>
                        <h4>Hard</h4>
                        <p>Unbeatable minimax AI. Can you manage a draw?</p>
                      </button>
                    </div>
                  </div>
                </div>
              ) : gameMode === 'multiplayer' ? (
                /* MULTIPLAYER LOBBY */
                <div className="game-launcher-lobby-view animate-scale-up">
                  <div className="lobby-back-bar">
                    <button onClick={handleBackToModeSelect} className="btn-back">
                      ← Back to Mode Selection
                    </button>
                  </div>

                  <div className="lobby-split-grid">
                    <div className="lobby-info-column">
                      <div className="game-badge-large">
                        <div className="xo-logo-container">
                          <svg className="svg-logo svg-x-logo" viewBox="0 0 50 50">
                            <line x1="12" y1="12" x2="38" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                            <line x1="38" y1="12" x2="12" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                          </svg>
                          <svg className="svg-logo svg-o-logo" viewBox="0 0 50 50">
                            <circle cx="25" cy="25" r="13" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" fill="none" />
                          </svg>
                        </div>
                      </div>
                      <h3>Tic-Tac-Toe Live</h3>
                      <p>
                        Match up with players in a real-time battle of logic. Create a custom private lobby and invite a friend using the code, or join a room someone else started.
                      </p>
                      <div className="game-rules-card">
                        <h5>Game Rules:</h5>
                        <ul>
                          <li>Players take turns placing X's and O's on a 3x3 grid.</li>
                          <li>Get three of your symbols in a row (vertical, horizontal, or diagonal) to win.</li>
                          <li>Matches are stored in your profile to update your rank.</li>
                        </ul>
                      </div>
                    </div>

                    <div className="lobby-actions-column">
                      <div className="action-card">
                        <h4>Start a New Match</h4>
                        <p>Generate a secure room and get a match code to invite players.</p>
                        <button
                          onClick={() => handleCreateRoom(activeGame)}
                          disabled={!isConnected}
                          className="btn-launch-primary"
                        >
                          Create Private Room
                        </button>
                      </div>

                      <div className="action-card">
                        <h4>Join Existing Match</h4>
                        <p>Enter a 5-digit room code to join an opponent's room.</p>
                        <form onSubmit={handleJoinRoom} className="dashboard-join-form">
                          <input
                            type="text"
                            placeholder="ENTER CODE"
                            value={roomCodeInput}
                            onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                            maxLength={5}
                            className="input-dashboard-code"
                          />
                          <button
                            type="submit"
                            disabled={!isConnected || !roomCodeInput.trim()}
                            className="btn-launch-accent"
                          >
                            Connect
                          </button>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* MODE SELECTION SCREEN */
                <div className="game-launcher-lobby-view animate-scale-up">
                  <div className="lobby-back-bar">
                    <button onClick={handleBackToCatalog} className="btn-back">
                      ← Back to Catalog
                    </button>
                  </div>
                  <div className="mode-select-container">
                    <h3 className="picker-title">How do you want to play?</h3>
                    <p className="picker-subtitle">Choose your battle arena.</p>
                    <div className="mode-select-grid">
                      <button className="mode-card multiplayer-card" onClick={handleSelectMultiplayer}>
                        <span className="mode-icon">👥</span>
                        <h4>Multiplayer</h4>
                        <p>Create or join a private room and play against a real opponent online.</p>
                        <span className="mode-tag online-tag">ONLINE</span>
                      </button>
                      <button className="mode-card ai-card" onClick={handleSelectAI}>
                        <span className="mode-icon">🤖</span>
                        <h4>Play vs AI</h4>
                        <p>Challenge the computer at Easy, Medium, or Hard difficulty levels.</p>
                        <span className="mode-tag ai-tag">OFFLINE</span>
                      </button>
                    </div>
                  </div>
                </div>
              )
            )
          ) : currentTab === 'home' ? (
            /* HOME / OVERVIEW TAB */
            <div className="tab-home-grid">
              {/* Quick Profile Summary Banner */}
              <section className="profile-banner-card">
                <div className="banner-details">
                  <h3>Glad to see you, {user?.username}!</h3>
                  <p>Check your statistics below, review active leaderboard spots, or launch your next game.</p>
                </div>
                {myStats && (
                  <div className="banner-stats-shortcut">
                    <span className="shortcut-title">Active Win Rate</span>
                    <span className="shortcut-value">{winRate}%</span>
                  </div>
                )}
              </section>

              {/* Stats Cards Section */}
              <div className="stats-row-grid">
                <div className="stat-metric-card wins-glow">
                  <div className="metric-header">
                    <span className="metric-label">Victories</span>
                    <span className="metric-icon wins">🏆</span>
                  </div>
                  <span className="metric-value">{myStats ? myStats.wins : 0}</span>
                  <div className="metric-footer text-success">Ranked wins</div>
                </div>

                <div className="stat-metric-card losses-glow">
                  <div className="metric-header">
                    <span className="metric-label">Defeats</span>
                    <span className="metric-icon losses">💀</span>
                  </div>
                  <span className="metric-value">{myStats ? myStats.losses : 0}</span>
                  <div className="metric-footer text-danger">Ranked losses</div>
                </div>

                <div className="stat-metric-card draws-glow">
                  <div className="metric-header">
                    <span className="metric-label">Draws</span>
                    <span className="metric-icon draws">🤝</span>
                  </div>
                  <span className="metric-value">{myStats ? myStats.draws : 0}</span>
                  <div className="metric-footer text-draw">Tied matches</div>
                </div>

                <div className="stat-metric-card rate-glow">
                  <div className="metric-header">
                    <span className="metric-label">Win Rate</span>
                    <span className="metric-icon rate">📈</span>
                  </div>
                  <div className="win-rate-display-container">
                    <span className="metric-value">{winRate}%</span>
                    <div className="win-rate-bar-track">
                      <div className="win-rate-bar-fill" style={{ width: `${winRate}%` }}></div>
                    </div>
                  </div>
                  <div className="metric-footer text-accent">Overall efficiency</div>
                </div>
              </div>

              {/* Leaderboard and Quick Launch Split */}
              <div className="overview-split-layout">
                {/* Global Leaderboard Preview */}
                <div className="overview-card leaderboard-preview">
                  <div className="card-header-row">
                    <h4>🏆 Top Contenders</h4>
                    <button onClick={() => navigateToTab('leaderboard')} className="btn-text-link">
                      View All
                    </button>
                  </div>
                  {leaderboard.length === 0 ? (
                    <div className="no-records-empty-box">
                      <span className="empty-trophy-icon">🏆</span>
                      <p className="no-records-text">No match records found yet.</p>
                      <span className="empty-subtext">Play a match to claim the #1 spot on the leaderboard!</span>
                    </div>
                  ) : (
                    <div className="mini-leaderboard-list">
                      {leaderboard.slice(0, 3).map((record, index) => (
                        <div
                          key={index}
                          className={`mini-leaderboard-row ${
                            record.username === user?.username ? 'current-user-row' : ''
                          }`}
                        >
                          <div className="rank-name-group">
                            <span className={`rank-tag rank-${index + 1}`}>
                              {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                            </span>
                            <span className="player-username">{record.username}</span>
                          </div>
                          <span className="player-wins">{record.wins} Wins</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Quick Launch Panel */}
                <div className="overview-card quick-launch-card">
                  <h4>🎮 Instant Match</h4>
                  <p>Select an arena below to jump directly into action.</p>
                  <div className="quick-launch-list">
                    <div className="quick-launch-action">
                      <div className="quick-launch-logo">
                        <div className="xo-logo-container">
                          <svg className="svg-logo svg-x-logo" viewBox="0 0 50 50">
                            <line x1="12" y1="12" x2="38" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                            <line x1="38" y1="12" x2="12" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                          </svg>
                          <svg className="svg-logo svg-o-logo" viewBox="0 0 50 50">
                            <circle cx="25" cy="25" r="13" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" fill="none" />
                          </svg>
                        </div>
                      </div>
                      <div className="quick-launch-details">
                        <h5>Tic-Tac-Toe Live</h5>
                        <p>Multiplayer & AI Modes</p>
                      </div>
                      <button onClick={() => handleLaunchGame('tictactoe')} className="btn-launch-round" title="Play Tic-Tac-Toe">
                        ▶
                      </button>
                    </div>

                    <div className="quick-launch-action">
                      <div className="quick-launch-logo chess-quick-logo">
                        <span className="crown-emoji">👑</span>
                      </div>
                      <div className="quick-launch-details">
                        <h5>Cosmic Chess</h5>
                        <p>Space Battles & AI</p>
                      </div>
                      <button onClick={() => handleLaunchGame('chess')} className="btn-launch-round btn-chess-launch" title="Play Chess">
                        ▶
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : currentTab === 'games' ? (
            /* GAME CATALOG TAB */
            <div className="catalog-container">
              <div className="catalog-header-bar">
                <h2 className="catalog-title">🎮 Game Arenas</h2>
                <p className="catalog-subtitle">
                  Browse our collection of multiplayer games. Select an arena to jump into online battles or train offline vs AI!
                </p>
              </div>
              <div className="catalog-grid">
                {/* TIC-TAC-TOE CARD */}
                <div className="game-catalog-card active-card">
                  <div className="catalog-card-glow tictactoe-glow"></div>
                  <div className="catalog-card-body">
                    <div className="game-icon-circle">
                      <div className="xo-logo-container">
                        <svg className="svg-logo svg-x-logo" viewBox="0 0 50 50">
                          <line x1="12" y1="12" x2="38" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                          <line x1="38" y1="12" x2="12" y2="38" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" />
                        </svg>
                        <svg className="svg-logo svg-o-logo" viewBox="0 0 50 50">
                          <circle cx="25" cy="25" r="13" stroke="currentColor" strokeWidth="6.5" strokeLinecap="round" fill="none" />
                        </svg>
                      </div>
                    </div>
                    <h3 className="game-card-title">Tic-Tac-Toe Live</h3>
                    <p className="game-card-desc">
                      Classic 3x3 strategy game. Play against others online in live real-time sessions or challenge AI.
                    </p>
                    <div className="game-card-footer">
                      <span className="game-status-pill online">PLAYABLE</span>
                      <button
                        onClick={() => handleLaunchGame('tictactoe')}
                        className="btn-launch-game-card"
                      >
                        Play Now
                      </button>
                    </div>
                  </div>
                </div>

                {/* COSMIC CHESS */}
                <div className="game-catalog-card active-card">
                  <div className="catalog-card-glow chess-glow"></div>
                  <div className="catalog-card-body">
                    <div className="game-icon-circle chess-icon">
                      <span className="icon-emoji crown-emoji">👑</span>
                    </div>
                    <h3 className="game-card-title">Cosmic Chess</h3>
                    <p className="game-card-desc">
                      Engage in interstellar intellectual battles. Neon glowing pieces and smart AI difficulty engines.
                    </p>
                    <div className="game-card-footer">
                      <span className="game-status-pill online">PLAYABLE</span>
                      <button
                        onClick={() => handleLaunchGame('chess')}
                        className="btn-launch-game-card btn-chess-card"
                      >
                        Play Now
                      </button>
                    </div>
                  </div>
                </div>

                {/* GALAXY BATTLESHIP (COMING SOON) */}
                <div className="game-catalog-card disabled-card">
                  <div className="catalog-card-body">
                    <div className="game-icon-circle battleship-icon">
                      <span className="icon-emoji rocket-emoji">🚀</span>
                    </div>
                    <h3 className="game-card-title">Galaxy Battleship</h3>
                    <p className="game-card-desc">
                      Deploy your fleet across orbital sectors, call air strikes, and sink opposing starships.
                    </p>
                    <div className="game-card-footer">
                      <span className="game-status-pill coming-soon">COMING SOON</span>
                      <button disabled className="btn-launch-game-card-disabled">
                        Locked
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* GLOBAL LEADERBOARD TAB */
            <div className="leaderboard-full-view">
              <div className="leaderboard-card-full">
                <div className="leaderboard-view-header">
                  <h3>🏆 Global Standings</h3>
                  <p>Top ranking competitors across all real-time matches.</p>
                </div>
                {leaderboard.length === 0 ? (
                  <p className="no-records-text">No match records found. Start playing to rank up!</p>
                ) : (
                  <div className="leaderboard-table-wrapper">
                    <table className="leaderboard-table">
                      <thead>
                        <tr>
                          <th>Rank</th>
                          <th>Player</th>
                          <th>Wins</th>
                          <th>Losses</th>
                          <th>Draws</th>
                          <th>Win Ratio</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.map((record, index) => {
                          const total = record.wins + record.losses + record.draws;
                          const ratio = total > 0 ? Math.round((record.wins / total) * 100) : 0;
                          const isCurrentUser = record.username === user?.username;
                          return (
                            <tr
                              key={index}
                              className={`leaderboard-row-item ${isCurrentUser ? 'current-user-row-highlight' : ''}`}
                            >
                              <td>
                                <span className={`table-rank-badge rank-${index + 1}`}>
                                  {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                                </span>
                              </td>
                              <td className="table-username">
                                {record.username} {isCurrentUser && <span className="you-pill">YOU</span>}
                              </td>
                              <td className="table-wins">{record.wins}</td>
                              <td className="table-losses">{record.losses}</td>
                              <td className="table-draws">{record.draws}</td>
                              <td className="table-ratio">
                                <div className="ratio-bar-wrapper">
                                  <span className="ratio-text">{ratio}%</span>
                                  <div className="ratio-track">
                                    <div className="ratio-fill" style={{ width: `${ratio}%` }}></div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

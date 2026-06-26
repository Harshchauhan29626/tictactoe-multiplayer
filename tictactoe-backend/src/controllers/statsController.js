const db = require('../config/db');

// In-memory stats fallback
const inMemoryStats = new Map();

const getLeaderboard = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM user_leaderboard LIMIT 10');
    return res.json({ leaderboard: result.rows });
  } catch (dbErr) {
    console.warn('PostgreSQL unavailable for leaderboard. Returning in-memory mock leaderboard.', dbErr.message);
    
    // Sort in-memory stats by wins
    const statsList = Array.from(inMemoryStats.values())
      .sort((a, b) => b.wins - a.wins)
      .slice(0, 10);

    return res.json({ 
      leaderboard: statsList,
      note: 'In-Memory Fallboard Data'
    });
  }
};

const getMyStats = async (req, res) => {
  const username = req.user?.username;

  if (!username) {
    return res.status(401).json({ error: 'Unauthorized access' });
  }

  try {
    const result = await db.query(
      'SELECT wins, losses, draws FROM user_leaderboard WHERE username = $1',
      [username]
    );

    if (result.rows.length > 0) {
      return res.json(result.rows[0]);
    } else {
      return res.json({ wins: 0, losses: 0, draws: 0 });
    }
  } catch (dbErr) {
    console.warn(`PostgreSQL unavailable for stats. Returning mock stats for user ${username}.`, dbErr.message);

    if (!inMemoryStats.has(username)) {
      inMemoryStats.set(username, { username, wins: 0, losses: 0, draws: 0 });
    }

    return res.json(inMemoryStats.get(username));
  }
};

// Helper: Record matchmaking outcome (called when a game completes)
const recordMatchResult = async (roomCode, playerXUsername, playerOUsername, winnerUsername, isDraw) => {
  // Try to write to Postgres
  try {
    // 1. Resolve IDs
    const userXRes = await db.query('SELECT id FROM users WHERE username = $1', [playerXUsername]);
    const userORes = await db.query('SELECT id FROM users WHERE username = $1', [playerOUsername]);

    const player_x_id = userXRes.rows[0]?.id || null;
    const player_o_id = userORes.rows[0]?.id || null;
    let winner_id = null;

    if (!isDraw && winnerUsername) {
      const winnerRes = await db.query('SELECT id FROM users WHERE username = $1', [winnerUsername]);
      winner_id = winnerRes.rows[0]?.id || null;
    }

    await db.query(
      'INSERT INTO matches (room_code, player_x_id, player_o_id, winner_id, is_draw) VALUES ($1, $2, $3, $4, $5)',
      [roomCode, player_x_id, player_o_id, winner_id, isDraw]
    );
    console.log(`Saved match ${roomCode} result to PostgreSQL.`);
  } catch (dbErr) {
    console.warn(`PostgreSQL match record failed. Syncing in-memory stats.`, dbErr.message);

    // Fallback in-memory
    if (playerXUsername) {
      if (!inMemoryStats.has(playerXUsername)) inMemoryStats.set(playerXUsername, { username: playerXUsername, wins: 0, losses: 0, draws: 0 });
      const stats = inMemoryStats.get(playerXUsername);
      if (isDraw) stats.draws++;
      else if (winnerUsername === playerXUsername) stats.wins++;
      else stats.losses++;
    }

    if (playerOUsername) {
      if (!inMemoryStats.has(playerOUsername)) inMemoryStats.set(playerOUsername, { username: playerOUsername, wins: 0, losses: 0, draws: 0 });
      const stats = inMemoryStats.get(playerOUsername);
      if (isDraw) stats.draws++;
      else if (winnerUsername === playerOUsername) stats.wins++;
      else stats.losses++;
    }
  }
};

module.exports = {
  getLeaderboard,
  getMyStats,
  recordMatchResult
};

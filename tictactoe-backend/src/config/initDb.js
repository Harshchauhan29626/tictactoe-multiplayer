const db = require('./db');

const initDb = async () => {
  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createMatchesTable = `
    CREATE TABLE IF NOT EXISTS matches (
      id SERIAL PRIMARY KEY,
      room_code VARCHAR(10) NOT NULL,
      player_x_id INT REFERENCES users(id) ON DELETE SET NULL,
      player_o_id INT REFERENCES users(id) ON DELETE SET NULL,
      winner_id INT REFERENCES users(id) ON DELETE SET NULL,
      is_draw BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const createStatsView = `
    CREATE OR REPLACE VIEW user_leaderboard AS
    SELECT 
      u.username,
      COUNT(CASE WHEN m.winner_id = u.id THEN 1 END) as wins,
      COUNT(CASE WHEN (m.player_x_id = u.id OR m.player_o_id = u.id) AND m.winner_id != u.id AND m.is_draw = FALSE THEN 1 END) as losses,
      COUNT(CASE WHEN (m.player_x_id = u.id OR m.player_o_id = u.id) AND m.is_draw = TRUE THEN 1 END) as draws
    FROM users u
    LEFT JOIN matches m ON m.player_x_id = u.id OR m.player_o_id = u.id
    GROUP BY u.id, u.username
    ORDER BY wins DESC;
  `;

  try {
    // Attempt connecting and querying
    await db.query(createUsersTable);
    await db.query(createMatchesTable);
    await db.query(createStatsView);
    console.log('PostgreSQL database tables and views verified/created successfully.');
    return true;
  } catch (err) {
    console.warn('⚠️ PostgreSQL initialization skipped or failed: Connection refused. (Server will fall back to in-memory game state). Reason:', err.message);
    return false;
  }
};

module.exports = initDb;

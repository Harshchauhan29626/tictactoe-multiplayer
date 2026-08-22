const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'tictactoe_secret_key';

// Mock DB in case PostgreSQL is disconnected
const inMemoryUsers = new Map();

const register = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    // Try PostgreSQL
    try {
      const result = await db.query(
        'INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username',
        [username, hashedPassword]
      );
      
      const user = result.rows[0];
      const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
      return res.status(201).json({ message: 'User registered successfully', token, user });
    } catch (dbErr) {
      if (dbErr.code === '23505') {
        return res.status(400).json({ error: 'Username already taken' });
      }
      console.warn('PostgreSQL unavailable for register. Falling back to in-memory.', dbErr.message);

      // Fallback in-memory
      if (inMemoryUsers.has(username)) {
        return res.status(400).json({ error: 'Username already taken' });
      }

      const mockId = inMemoryUsers.size + 1;
      const mockUser = { id: mockId, username, password_hash: hashedPassword };
      inMemoryUsers.set(username, mockUser);

      const token = jwt.sign({ id: mockId, username }, JWT_SECRET, { expiresIn: '24h' });
      return res.status(201).json({ 
        message: 'User registered successfully (In-Memory Fallback)', 
        token, 
        user: { id: mockId, username } 
      });
    }
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
};

const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    // Try PostgreSQL
    try {
      const result = await db.query('SELECT * FROM users WHERE username = $1', [username]);
      if (result.rows.length > 0) {
        const user = result.rows[0];
        const isValid = await bcrypt.compare(password, user.password_hash);
        if (!isValid) {
          return res.status(400).json({ error: 'Invalid username or password' });
        }
        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
        return res.json({ token, user: { id: user.id, username: user.username } });
      }
    } catch (dbErr) {
      console.warn('PostgreSQL unavailable for login. Falling back to in-memory.', dbErr.message);
    }

    // Fallback in-memory
    const user = inMemoryUsers.get(username);
    if (!user) {
      return res.status(400).json({ error: 'User not found or DB unavailable' });
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
    return res.json({ 
      token, 
      user: { id: user.id, username: user.username },
      note: 'In-Memory Authenticated'
    });

  } catch (error) {
    return res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
};

module.exports = {
  register,
  login
};

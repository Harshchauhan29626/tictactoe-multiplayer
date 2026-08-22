const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

// Dynamic CORS configuration
const corsOrigin = (process.env.CLIENT_URL === '*' || !process.env.CLIENT_URL) 
  ? (origin, callback) => callback(null, true) 
  : process.env.CLIENT_URL;

// Enable CORS for REST API endpoints
app.use(cors({
  origin: corsOrigin,
  credentials: true
}));

// Express middleware
app.use(express.json());

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Tic-Tac-Toe Backend is running', timestamp: new Date().toISOString() });
});

// API Routes
const authController = require('./controllers/authController');
const statsController = require('./controllers/statsController');
const authenticateToken = require('./middleware/auth');

app.post('/api/auth/register', authController.register);
app.post('/api/auth/login', authController.login);
app.get('/api/stats/leaderboard', statsController.getLeaderboard);
app.get('/api/stats/me', authenticateToken, statsController.getMyStats);

// Configure Socket.io with CORS
const io = new Server(server, {
  cors: {
    origin: corsOrigin,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Import game socket logic and initialize it
const registerGameSocket = require('./sockets/gameSocket');
registerGameSocket(io);

const initDb = require('./config/initDb');

// Start the server
const PORT = process.env.PORT || 5000;
server.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  await initDb();
});

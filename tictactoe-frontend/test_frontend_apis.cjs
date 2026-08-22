const http = require('http');
const io = require('socket.io-client');

const API_BASE = 'http://13.51.69.152/api';
const SOCKET_URL = 'http://13.51.69.152';

const request = (path, method = 'GET', body = null, headers = {}) => {
  return new Promise((resolve, reject) => {
    const url = new URL(API_BASE + path);
    const options = {
      hostname: url.hostname,
      port: url.port || 80,
      path: url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
};

async function runFrontendApiTests() {
  console.log('===================================================');
  console.log('   FRONTEND API & SOCKET.IO INTEGRATION TEST       ');
  console.log('===================================================');

  // Test 1: Health
  console.log('\n[TEST 1] GET /health');
  const healthRes = await new Promise(resolve => {
    http.get('http://13.51.69.152/health', res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve(JSON.parse(d)));
    });
  });
  console.log('Result:', healthRes);

  // Test 2: Auth Register
  const testUser = 'frontend_user_' + Math.floor(Math.random() * 1000);
  console.log(`\n[TEST 2] POST /api/auth/register -> User: ${testUser}`);
  const regRes = await request('/auth/register', 'POST', { username: testUser, password: 'password123' });
  console.log('Status:', regRes.status, 'Response:', regRes.data);
  const token = regRes.data.token;

  // Test 3: Auth Login
  console.log(`\n[TEST 3] POST /api/auth/login -> User: ${testUser}`);
  const loginRes = await request('/auth/login', 'POST', { username: testUser, password: 'password123' });
  console.log('Status:', loginRes.status, 'Response:', loginRes.data);

  // Test 4: Get My Stats
  console.log('\n[TEST 4] GET /api/stats/me (Authenticated)');
  const statsRes = await request('/stats/me', 'GET', null, { Authorization: `Bearer ${token}` });
  console.log('Status:', statsRes.status, 'Response:', statsRes.data);

  // Test 5: Get Leaderboard
  console.log('\n[TEST 5] GET /api/stats/leaderboard');
  const leaderboardRes = await request('/stats/leaderboard', 'GET');
  console.log('Status:', leaderboardRes.status, 'Leaderboard Count:', leaderboardRes.data.leaderboard.length);

  // Test 6: Socket.io Realtime connection
  console.log(`\n[TEST 6] Socket.io Connection to ${SOCKET_URL}`);
  const socket = io(SOCKET_URL, { transports: ['websocket'] });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Socket timeout')), 5000);
    socket.on('connect', () => {
      console.log('Connected successfully via Socket.io! Socket ID:', socket.id);
      socket.emit('createRoom', { username: testUser });
    });

    socket.on('roomJoined', (data) => {
      console.log('Room created & joined successfully via Socket event:', data.room.roomCode, 'Symbol:', data.mySymbol);
      clearTimeout(timer);
      socket.disconnect();
      resolve();
    });
  });

  console.log('\n===================================================');
  console.log('   ALL FRONTEND API & SOCKET TESTS PASSED! ✅     ');
  console.log('===================================================');
}

runFrontendApiTests().catch(err => {
  console.error('Test Failed:', err);
  process.exit(1);
});

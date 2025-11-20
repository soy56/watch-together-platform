require('dotenv').config();
const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/database');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

connectDB();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use('/api/', limiter);

app.use('/api/auth', require('./routes/auth'));
app.use('/api/rooms', require('./routes/rooms'));
app.use('/api/videos', require('./routes/videos'));

app.get('/', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Watch Together Platform API root',
    health: '/health'
  });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Watch Together Platform API is running',
    timestamp: new Date(),
    database: 'Connected'
  });
});

require('./socket/handlers')(io);

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║   🎬 Watch Together Platform Backend        ║
║   Created by: Souvik Patra                  ║
║   Server running on port: ${PORT}              ║
║   Environment: ${process.env.NODE_ENV || 'development'}                   ║
╚══════════════════════════════════════════════╝
  `);
});

module.exports = { app, server, io };
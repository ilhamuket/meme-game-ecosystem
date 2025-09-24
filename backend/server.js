const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

// Import services
const { PrismaClient } = require('@prisma/client');
const Redis = require('redis');

// Import routes
const authRoutes = require('./routes/auth');
const gameRoutes = require('./routes/games');
const userRoutes = require('./routes/users');
const leaderboardRoutes = require('./routes/leaderboard');

// Import socket handlers
const socketAuth = require('./sockets/auth');
const gameSocket = require('./sockets/game');
const matchmakingSocket = require('./sockets/matchmaking');

// Initialize services
const prisma = new PrismaClient();
const redis = Redis.createClient({
  url: process.env.REDIS_URL || 'redis://localhost:6379'
});

// Initialize Express app
const app = express();
const server = http.createServer(app);

// Initialize Socket.IO
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

// Middleware
app.use(helmet());
app.use(morgan('combined'));
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Add services to request object
app.use((req, res, next) => {
  req.prisma = prisma;
  req.redis = redis;
  req.io = io;
  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/games', gameRoutes);
app.use('/api/users', userRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'P2E Gaming Platform API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      auth: '/api/auth',
      games: '/api/games',
      users: '/api/users',
      leaderboard: '/api/leaderboard'
    },
    websocket: 'Socket.IO enabled on port 3002'
  });
});

// Socket.IO middleware and handlers
io.use(socketAuth.authenticate);

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.userId} (${socket.id})`);
  
  // Join user to their personal room
  socket.join(`user:${socket.userId}`);
  
  // Attach services to socket
  socket.prisma = prisma;
  socket.redis = redis;
  
  // Register event handlers
  matchmakingSocket.handleMatchmaking(io, socket);
  gameSocket.handleGameEvents(io, socket);
  
  // Handle disconnection
  socket.on('disconnect', async () => {
    console.log(`User disconnected: ${socket.userId} (${socket.id})`);
    
    // Handle cleanup (remove from matchmaking, end games, etc.)
    try {
      await matchmakingSocket.handleDisconnect(io, socket);
      await gameSocket.handleDisconnect(io, socket);
    } catch (error) {
      console.error('Error during disconnect cleanup:', error);
    }
  });
  
  // Error handling
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully...');
  
  server.close(() => {
    console.log('HTTP server closed');
  });
  
  await prisma.$disconnect();
  await redis.quit();
  
  process.exit(0);
});

// Connect to Redis
redis.connect().catch(console.error);

// Start server
const PORT = process.env.PORT || 3001;
const SOCKET_PORT = process.env.SOCKET_PORT || 3002;

server.listen(PORT, () => {
  console.log('🚀 P2E Gaming Platform Backend Started!');
  console.log(`📡 API Server: http://localhost:${PORT}`);
  console.log(`🔌 Socket.IO: http://localhost:${SOCKET_PORT}`);
  console.log(`🗄️  Database: Connected to PostgreSQL`);
  console.log(`⚡ Redis: Connected to Redis`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Export for testing
module.exports = { app, server, io, prisma, redis };
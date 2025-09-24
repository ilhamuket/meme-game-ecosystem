const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Socket.IO authentication middleware
const authenticate = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    
    if (!token) {
      return next(new Error('Authentication token required'));
    }
    
    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });
    
    if (!user) {
      return next(new Error('Invalid token - user not found'));
    }
    
    // Add user info to socket
    socket.userId = user.id;
    socket.walletAddress = user.walletAddress;
    socket.user = user;
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new Error('Invalid token'));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new Error('Token expired'));
    }
    
    console.error('Socket auth error:', error);
    next(new Error('Authentication failed'));
  }
};

// Store active users
const activeUsers = new Map();

// Handle user connection
const handleConnect = (socket) => {
  const userId = socket.userId;
  
  // Add to active users
  activeUsers.set(userId, {
    socketId: socket.id,
    userId: userId,
    walletAddress: socket.walletAddress,
    connectedAt: new Date(),
    currentGame: null,
    status: 'online'
  });
  
  console.log(`User connected: ${userId} (${socket.id})`);
  
  // Notify other users (optional)
  socket.broadcast.emit('user_connected', {
    userId: userId,
    walletAddress: socket.walletAddress
  });
};

// Handle user disconnection
const handleDisconnect = (socket) => {
  const userId = socket.userId;
  
  if (activeUsers.has(userId)) {
    const user = activeUsers.get(userId);
    
    // Clean up any ongoing games
    if (user.currentGame) {
      socket.to(`game:${user.currentGame}`).emit('player_disconnected', {
        userId: userId,
        walletAddress: socket.walletAddress
      });
    }
    
    // Remove from active users
    activeUsers.delete(userId);
    
    console.log(`User disconnected: ${userId} (${socket.id})`);
    
    // Notify other users
    socket.broadcast.emit('user_disconnected', {
      userId: userId
    });
  }
};

// Get active user by userId
const getActiveUser = (userId) => {
  return activeUsers.get(userId);
};

// Get all active users
const getActiveUsers = () => {
  return Array.from(activeUsers.values());
};

// Update user status
const updateUserStatus = (userId, status, gameId = null) => {
  if (activeUsers.has(userId)) {
    const user = activeUsers.get(userId);
    user.status = status;
    user.currentGame = gameId;
    activeUsers.set(userId, user);
  }
};

// Check if user is online
const isUserOnline = (userId) => {
  return activeUsers.has(userId);
};

// Get user's socket
const getUserSocket = (io, userId) => {
  const user = getActiveUser(userId);
  if (user) {
    return io.sockets.sockets.get(user.socketId);
  }
  return null;
};

module.exports = {
  authenticate,
  handleConnect,
  handleDisconnect,
  getActiveUser,
  getActiveUsers,
  updateUserStatus,
  isUserOnline,
  getUserSocket,
  activeUsers
};
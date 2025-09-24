const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const solanaService = require('../services/solana');

const router = express.Router();

// Validation middleware
const validateWalletLogin = [
  body('walletAddress')
    .isLength({ min: 32, max: 44 })
    .withMessage('Invalid wallet address format'),
  body('signature')
    .notEmpty()
    .withMessage('Signature is required'),
  body('message')
    .notEmpty()
    .withMessage('Message is required')
];

// Generate login message
router.post('/generate-message', async (req, res) => {
  try {
    const { walletAddress } = req.body;
    
    if (!walletAddress) {
      return res.status(400).json({ error: 'Wallet address is required' });
    }
    
    // Generate a unique nonce for this login attempt
    const nonce = Date.now().toString();
    const message = `Sign this message to login to P2E Gaming Platform\n\nNonce: ${nonce}`;
    
    // Store nonce temporarily in Redis with 5 minute expiration
    await req.redis.setEx(`login_nonce:${walletAddress}`, 300, nonce);
    
    res.json({ 
      message,
      nonce 
    });
  } catch (error) {
    console.error('Generate message error:', error);
    res.status(500).json({ error: 'Failed to generate login message' });
  }
});

// Wallet-based login
router.post('/login', validateWalletLogin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { walletAddress, signature, message } = req.body;
    
    // Verify the signature
    const isValidSignature = await solanaService.verifySignature(
      walletAddress, 
      signature, 
      message
    );
    
    if (!isValidSignature) {
      return res.status(401).json({ error: 'Invalid signature' });
    }
    
    // Check if nonce exists and matches
    const storedNonce = await req.redis.get(`login_nonce:${walletAddress}`);
    const messageNonce = message.match(/Nonce: (\d+)/)?.[1];
    
    if (!storedNonce || storedNonce !== messageNonce) {
      return res.status(401).json({ error: 'Invalid or expired nonce' });
    }
    
    // Clear the used nonce
    await req.redis.del(`login_nonce:${walletAddress}`);
    
    // Find or create user
    let user = await req.prisma.user.findUnique({
      where: { walletAddress }
    });
    
    if (!user) {
      user = await req.prisma.user.create({
        data: {
          walletAddress,
          lastLoginAt: new Date()
        }
      });
    } else {
      // Update last login
      user = await req.prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() }
      });
    }
    
    // Get token balance from Solana
    const tokenBalance = await solanaService.getTokenBalance(walletAddress);
    
    // Update user token balance
    await req.prisma.user.update({
      where: { id: user.id },
      data: { tokenBalance: BigInt(tokenBalance) }
    });
    
    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id, 
        walletAddress: user.walletAddress 
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        walletAddress: user.walletAddress,
        username: user.username,
        avatar: user.avatar,
        totalGames: user.totalGames,
        totalWins: user.totalWins,
        totalLosses: user.totalLosses,
        tokenBalance: user.tokenBalance.toString(),
        stakedTokens: user.stakedTokens.toString(),
        createdAt: user.createdAt
      }
    });
    
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Refresh token balance
router.post('/refresh-balance', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header required' });
    }
    
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const user = await req.prisma.user.findUnique({
      where: { id: decoded.userId }
    });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    // Get fresh token balance from Solana
    const tokenBalance = await solanaService.getTokenBalance(user.walletAddress);
    
    // Update user balance
    const updatedUser = await req.prisma.user.update({
      where: { id: user.id },
      data: { tokenBalance: BigInt(tokenBalance) }
    });
    
    res.json({
      success: true,
      tokenBalance: updatedUser.tokenBalance.toString()
    });
    
  } catch (error) {
    console.error('Refresh balance error:', error);
    res.status(500).json({ error: 'Failed to refresh balance' });
  }
});

// Verify token endpoint
router.get('/verify', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({ error: 'Authorization header required' });
    }
    
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const user = await req.prisma.user.findUnique({
      where: { id: decoded.userId }
    });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      success: true,
      user: {
        id: user.id,
        walletAddress: user.walletAddress,
        username: user.username,
        avatar: user.avatar,
        totalGames: user.totalGames,
        totalWins: user.totalWins,
        totalLosses: user.totalLosses,
        tokenBalance: user.tokenBalance.toString(),
        stakedTokens: user.stakedTokens.toString(),
        createdAt: user.createdAt
      }
    });
    
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    
    console.error('Verify token error:', error);
    res.status(500).json({ error: 'Token verification failed' });
  }
});

// Logout (optional - mainly for clearing server-side sessions if needed)
router.post('/logout', (req, res) => {
  // Since we're using stateless JWT, logout is mainly handled client-side
  // But we can add any server-side cleanup here if needed
  res.json({ success: true, message: 'Logged out successfully' });
});

module.exports = router;
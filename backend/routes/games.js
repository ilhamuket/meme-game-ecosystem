const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const gameService = require('../services/game');

const router = express.Router();

// Get all available game types
router.get('/types', async (req, res) => {
  try {
    const gameTypes = await req.prisma.gameType.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        displayName: true,
        description: true,
        entryFee: true,
        winReward: true,
        maxPlayers: true,
        minPlayers: true,
        duration: true,
        rules: true,
        settings: true
      }
    });
    
    // Convert BigInt to string for JSON serialization
    const serializedGameTypes = gameTypes.map(gt => ({
      ...gt,
      entryFee: gt.entryFee.toString(),
      winReward: gt.winReward.toString()
    }));
    
    res.json({ gameTypes: serializedGameTypes });
  } catch (error) {
    console.error('Get game types error:', error);
    res.status(500).json({ error: 'Failed to fetch game types' });
  }
});

// Get specific game type
router.get('/types/:name', async (req, res) => {
  try {
    const { name } = req.params;
    
    const gameType = await req.prisma.gameType.findUnique({
      where: { name, isActive: true }
    });
    
    if (!gameType) {
      return res.status(404).json({ error: 'Game type not found' });
    }
    
    res.json({
      gameType: {
        ...gameType,
        entryFee: gameType.entryFee.toString(),
        winReward: gameType.winReward.toString()
      }
    });
  } catch (error) {
    console.error('Get game type error:', error);
    res.status(500).json({ error: 'Failed to fetch game type' });
  }
});

// Get user's game history
router.get('/history', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, gameType } = req.query;
    const userId = req.user.id;
    
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const where = {
      players: {
        some: { id: userId }
      }
    };
    
    if (gameType) {
      where.gameType = { name: gameType };
    }
    
    const [matches, total] = await Promise.all([
      req.prisma.gameMatch.findMany({
        where,
        skip,
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
        include: {
          gameType: {
            select: {
              name: true,
              displayName: true
            }
          },
          players: {
            select: {
              id: true,
              username: true,
              walletAddress: true
            }
          }
        }
      }),
      req.prisma.gameMatch.count({ where })
    ]);
    
    // Serialize BigInt fields
    const serializedMatches = matches.map(match => ({
      ...match,
      entryFee: match.entryFee.toString(),
      totalPrize: match.totalPrize.toString(),
      isWinner: match.winnerId === userId,
      playerCount: match.players.length
    }));
    
    res.json({
      matches: serializedMatches,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get game history error:', error);
    res.status(500).json({ error: 'Failed to fetch game history' });
  }
});

// Get active games (for spectating or rejoining)
router.get('/active', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const activeMatches = await req.prisma.gameMatch.findMany({
      where: {
        AND: [
          {
            players: {
              some: { id: userId }
            }
          },
          {
            status: {
              in: ['waiting', 'active']
            }
          }
        ]
      },
      include: {
        gameType: {
          select: {
            name: true,
            displayName: true,
            duration: true
          }
        },
        players: {
          select: {
            id: true,
            username: true,
            walletAddress: true
          }
        }
      }
    });
    
    // Serialize BigInt fields
    const serializedMatches = activeMatches.map(match => ({
      ...match,
      entryFee: match.entryFee.toString(),
      totalPrize: match.totalPrize.toString(),
      playerCount: match.players.length
    }));
    
    res.json({ activeMatches: serializedMatches });
  } catch (error) {
    console.error('Get active games error:', error);
    res.status(500).json({ error: 'Failed to fetch active games' });
  }
});

// Get match details
router.get('/match/:matchId', auth, async (req, res) => {
  try {
    const { matchId } = req.params;
    const userId = req.user.id;
    
    const match = await req.prisma.gameMatch.findUnique({
      where: { id: matchId },
      include: {
        gameType: true,
        players: {
          select: {
            id: true,
            username: true,
            walletAddress: true,
            avatar: true
          }
        },
        gameActions: {
          include: {
            user: {
              select: {
                id: true,
                username: true
              }
            }
          },
          orderBy: { timestamp: 'asc' }
        }
      }
    });
    
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }
    
    // Check if user is a player (for privacy)
    const isPlayer = match.players.some(p => p.id === userId);
    
    if (!isPlayer && match.status !== 'completed') {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    // Serialize BigInt fields
    const serializedMatch = {
      ...match,
      entryFee: match.entryFee.toString(),
      totalPrize: match.totalPrize.toString(),
      gameType: {
        ...match.gameType,
        entryFee: match.gameType.entryFee.toString(),
        winReward: match.gameType.winReward.toString()
      },
      isWinner: match.winnerId === userId,
      playerCount: match.players.length
    };
    
    res.json({ match: serializedMatch });
  } catch (error) {
    console.error('Get match details error:', error);
    res.status(500).json({ error: 'Failed to fetch match details' });
  }
});

// Create a new game match (for testing/admin purposes)
router.post('/create-match', auth, [
  body('gameTypeId').notEmpty().withMessage('Game type ID is required'),
  body('maxPlayers').isInt({ min: 2, max: 10 }).withMessage('Max players must be between 2 and 10')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { gameTypeId, maxPlayers } = req.body;
    const userId = req.user.id;
    
    // Check if game type exists
    const gameType = await req.prisma.gameType.findUnique({
      where: { id: gameTypeId, isActive: true }
    });
    
    if (!gameType) {
      return res.status(404).json({ error: 'Game type not found' });
    }
    
    // Check if user has sufficient balance
    const user = await req.prisma.user.findUnique({
      where: { id: userId }
    });
    
    if (user.tokenBalance < gameType.entryFee) {
      return res.status(400).json({ error: 'Insufficient token balance' });
    }
    
    // Create the match
    const match = await gameService.createMatch(req.prisma, gameType, {
      maxPlayers: maxPlayers || gameType.maxPlayers,
      creatorId: userId
    });
    
    res.json({
      success: true,
      match: {
        ...match,
        entryFee: match.entryFee.toString(),
        totalPrize: match.totalPrize.toString()
      }
    });
  } catch (error) {
    console.error('Create match error:', error);
    res.status(500).json({ error: 'Failed to create match' });
  }
});

// Get game statistics
router.get('/stats', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get user stats
    const user = await req.prisma.user.findUnique({
      where: { id: userId }
    });
    
    // Get game type stats
    const gameTypeStats = await req.prisma.gameMatch.groupBy({
      by: ['gameTypeId'],
      where: {
        players: {
          some: { id: userId }
        },
        status: 'completed'
      },
      _count: {
        id: true
      },
      _sum: {
        totalPrize: true
      }
    });
    
    // Get recent activity
    const recentMatches = await req.prisma.gameMatch.findMany({
      where: {
        players: {
          some: { id: userId }
        }
      },
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        gameType: {
          select: {
            name: true,
            displayName: true
          }
        }
      }
    });
    
    const stats = {
      totalGames: user.totalGames,
      totalWins: user.totalWins,
      totalLosses: user.totalLosses,
      winRate: user.totalGames > 0 ? (user.totalWins / user.totalGames * 100).toFixed(2) : 0,
      totalEarned: user.totalEarned.toString(),
      totalSpent: user.totalSpent.toString(),
      netProfit: (user.totalEarned - user.totalSpent).toString(),
      gameTypeStats: gameTypeStats.map(stat => ({
        ...stat,
        totalPrize: stat._sum.totalPrize?.toString() || '0'
      })),
      recentMatches: recentMatches.map(match => ({
        ...match,
        entryFee: match.entryFee.toString(),
        totalPrize: match.totalPrize.toString(),
        isWinner: match.winnerId === userId
      }))
    };
    
    res.json({ stats });
  } catch (error) {
    console.error('Get game stats error:', error);
    res.status(500).json({ error: 'Failed to fetch game statistics' });
  }
});

module.exports = router;
const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const router = express.Router();

/**
 * @route GET /api/leaderboard
 * @desc Get leaderboard data, can be filtered by period and game type
 * @access Public (with optional auth)
 */
router.get('/', optionalAuth, async (req, res) => {
    try {
        const { period = 'all_time', gameType, page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);
        const take = parseInt(limit);

        const where = {
            period
        };

        if (gameType) {
            const gameTypeData = await prisma.gameType.findUnique({
                where: { name: gameType }
            });
            if (gameTypeData) {
                where.gameTypeId = gameTypeData.id;
            } else {
                return res.status(404).json({ error: 'Game type not found' });
            }
        }

        const [leaderboard, total] = await Promise.all([
            prisma.leaderboardEntry.findMany({
                where,
                skip,
                take,
                orderBy: { score: 'desc' },
                include: {
                    user: {
                        select: {
                            id: true,
                            username: true,
                            walletAddress: true,
                            avatar: true,
                        }
                    }
                }
            }),
            prisma.leaderboardEntry.count({ where })
        ]);

        const serializedLeaderboard = leaderboard.map((entry, index) => ({
            ...entry,
            rank: skip + index + 1,
            user: entry.user
        }));

        res.json({
            leaderboard: serializedLeaderboard,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / take)
            }
        });

    } catch (error) {
        console.error('Get leaderboard error:', error);
        res.status(500).json({ error: 'Failed to fetch leaderboard data' });
    }
});

// Helper routes for specific periods (redirects to main route)
router.get('/global', (req, res) => {
    req.query.period = 'all_time';
    router.handle(req, res);
});

router.get('/daily', (req, res) => {
    req.query.period = 'daily';
    router.handle(req, res);
});

router.get('/weekly', (req, res) => {
    req.query.period = 'weekly';
    router.handle(req, res);
});

router.get('/monthly', (req, res) => {
    req.query.period = 'monthly';
    router.handle(req, res);
});

module.exports = router;

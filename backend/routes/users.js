const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const router = express.Router();

/**
 * @route GET /api/users/profile
 * @desc Get the authenticated user's profile
 * @access Private
 */
router.get('/profile', auth, async (req, res) => {
    try {
        // Since `auth` middleware adds the user object to the request, we can just return it.
        const user = req.user;

        // Convert BigInt values to strings for JSON serialization
        const serializedUser = {
            ...user,
            totalEarned: user.totalEarned.toString(),
            totalSpent: user.totalSpent.toString(),
            tokenBalance: user.tokenBalance.toString(),
            stakedTokens: user.stakedTokens.toString(),
        };

        res.json({
            success: true,
            user: serializedUser
        });

    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Failed to fetch user profile' });
    }
});

/**
 * @route PUT /api/users/profile
 * @desc Update the authenticated user's profile
 * @access Private
 */
router.put('/profile', auth, [
    body('username')
        .optional()
        .isLength({ min: 3, max: 20 })
        .withMessage('Username must be between 3 and 20 characters long'),
    body('avatar')
        .optional()
        .isURL()
        .withMessage('Avatar must be a valid URL'),
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }

        const userId = req.user.id;
        const { username, avatar } = req.body;

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: {
                username,
                avatar
            }
        });

        // Convert BigInt values to strings for JSON serialization
        const serializedUser = {
            ...updatedUser,
            totalEarned: updatedUser.totalEarned.toString(),
            totalSpent: updatedUser.totalSpent.toString(),
            tokenBalance: updatedUser.tokenBalance.toString(),
            stakedTokens: updatedUser.stakedTokens.toString(),
        };

        res.json({
            success: true,
            message: 'Profile updated successfully',
            user: serializedUser
        });

    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Failed to update user profile' });
    }
});

/**
 * @route GET /api/users/stats
 * @desc Get the authenticated user's detailed statistics
 * @access Private
 */
router.get('/stats', auth, async (req, res) => {
    try {
        const user = req.user;

        const stats = {
            totalGames: user.totalGames,
            totalWins: user.totalWins,
            totalLosses: user.totalLosses,
            winRate: user.totalGames > 0 ? (user.totalWins / user.totalGames * 100).toFixed(2) : '0.00',
            totalEarned: user.totalEarned.toString(),
            totalSpent: user.totalSpent.toString(),
            netProfit: (user.totalEarned - user.totalSpent).toString(),
        };

        res.json({
            success: true,
            stats
        });

    } catch (error) {
        console.error('Get user stats error:', error);
        res.status(500).json({ error: 'Failed to fetch user stats' });
    }
});

/**
 * @route GET /api/users/achievements
 * @desc Get the authenticated user's achievements (Placeholder)
 * @access Private
 */
router.get('/achievements', auth, (req, res) => {
    // Note: The database schema does not currently have an achievements model.
    // This is a placeholder for a future feature.
    res.json({
        success: true,
        message: 'This feature is under development.',
        achievements: []
    });
});

module.exports = router;

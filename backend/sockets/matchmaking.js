const socketAuth = require('./auth');
const gameService = require('../services/game');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Store matchmaking queues
const matchmakingQueues = new Map(); // gameType -> array of players

// Handle matchmaking events
const handleMatchmaking = (io, socket) => {
    // Join matchmaking queue
    socket.on('find_match', async (data) => {
        try {
            const { gameType, maxPlayers } = data;
            const userId = socket.userId;
            const gameTypeData = await prisma.gameType.findUnique({
                where: { name: gameType, isActive: true }
            });

            if (!gameTypeData) {
                return socket.emit('matchmaking_error', {
                    error: 'Invalid game type'
                });
            }

            const user = await prisma.user.findUnique({
                where: { id: userId }
            });

            if (user.tokenBalance < gameTypeData.entryFee) {
                return socket.emit('matchmaking_error', {
                    error: 'Insufficient token balance',
                    required: gameTypeData.entryFee.toString(),
                    current: user.tokenBalance.toString()
                });
            }

            const activeUser = socketAuth.getActiveUser(userId);
            if (activeUser && (activeUser.status === 'in_queue' || activeUser.status === 'in_game')) {
                return socket.emit('matchmaking_error', {
                    error: 'Already in queue or game'
                });
            }

            if (!matchmakingQueues.has(gameType)) {
                matchmakingQueues.set(gameType, []);
            }

            const queue = matchmakingQueues.get(gameType);
            const playerData = {
                userId,
                socketId: socket.id,
                walletAddress: socket.walletAddress,
                username: user.username,
                joinedAt: new Date(),
                maxPlayers: maxPlayers || gameTypeData.maxPlayers
            };

            queue.push(playerData);
            socketAuth.updateUserStatus(userId, 'in_queue');
            socket.join(`matchmaking:${gameType}`);

            socket.emit('matchmaking_joined', {
                gameType,
                queuePosition: queue.length,
                estimatedWait: Math.max(30, queue.length * 10)
            });

            console.log(`User ${userId} joined ${gameType} queue. Queue size: ${queue.length}`);
            
            await tryCreateMatch(io, prisma, gameType, gameTypeData);

        } catch (error) {
            console.error('Find match error:', error);
            socket.emit('matchmaking_error', {
                error: 'Failed to join matchmaking'
            });
        }
    });

    socket.on('leave_queue', async (data) => {
        try {
            const { gameType } = data;
            const userId = socket.userId;
            removeFromQueue(gameType, userId);
            socketAuth.updateUserStatus(userId, 'online');
            socket.leave(`matchmaking:${gameType}`);
            socket.emit('matchmaking_left', { gameType });
            console.log(`User ${userId} left ${gameType} queue`);
        } catch (error) {
            console.error('Leave queue error:', error);
        }
    });

    socket.on('queue_status', (data) => {
        try {
            const { gameType } = data;
            const queue = matchmakingQueues.get(gameType) || [];
            const userPosition = queue.findIndex(p => p.userId === socket.userId);

            socket.emit('queue_status_update', {
                gameType,
                queueSize: queue.length,
                userPosition: userPosition + 1,
                estimatedWait: Math.max(30, userPosition * 10)
            });

        } catch (error) {
            console.error('Queue status error:', error);
        }
    });
};

const tryCreateMatch = async (io, prisma, gameType, gameTypeData) => {
    try {
        const queue = matchmakingQueues.get(gameType) || [];
        if (queue.length < gameTypeData.minPlayers) {
            return;
        }

        const playerGroups = new Map();
        queue.forEach(player => {
            const maxPlayers = player.maxPlayers;
            if (!playerGroups.has(maxPlayers)) {
                playerGroups.set(maxPlayers, []);
            }
            playerGroups.get(maxPlayers).push(player);
        });

        for (const [maxPlayers, players] of playerGroups) {
            if (players.length >= gameTypeData.minPlayers) {
                const matchPlayers = players.slice(0, maxPlayers);
                const match = await createMatchFromQueue(io, prisma, gameType, gameTypeData, matchPlayers);

                if (match) {
                    matchPlayers.forEach(player => {
                        removeFromQueue(gameType, player.userId);
                    });
                }
            }
        }
    } catch (error) {
        console.error('Try create match error:', error);
    }
};

const createMatchFromQueue = async (io, prisma, gameType, gameTypeData, players) => {
    try {
        console.log(`Creating ${gameType} match with ${players.length} players`);

        const match = await gameService.createMatch(
            prisma,
            gameTypeData,
            {
                maxPlayers: players.length,
                players: players.map(p => p.userId)
            }
        );

        players.forEach(player => {
            socketAuth.updateUserStatus(player.userId, 'in_game', match.id);
        });

        const roomName = `game:${match.id}`;
        players.forEach(player => {
            const socket = io.sockets.sockets.get(player.socketId);
            if (socket) {
                socket.leave(`matchmaking:${gameType}`);
                socket.join(roomName);
                socket.emit('match_found', {
                    matchId: match.id,
                    gameType: gameType,
                    players: players.map(p => ({
                        userId: p.userId,
                        username: p.username,
                        walletAddress: p.walletAddress
                    })),
                    entryFee: gameTypeData.entryFee.toString(),
                    startTime: Date.now() + 5000
                });
            }
        });

        setTimeout(() => {
            io.to(roomName).emit('match_starting', {
                matchId: match.id,
                countdown: 3
            });

            setTimeout(async () => {
                await startGameMatch(io, prisma, match, gameTypeData);
            }, 3000);
        }, 5000);

        return match;

    } catch (error) {
        console.error('Create match from queue error:', error);
        players.forEach(player => {
            const socket = io.sockets.sockets.get(player.socketId);
            if (socket) {
                socket.emit('matchmaking_error', {
                    error: 'Failed to create match'
                });
            }
        });
        return null;
    }
};

const startGameMatch = async (io, prisma, match, gameTypeData) => {
    try {
        const roomName = `game:${match.id}`;
        const initialGameState = gameService.initializeGameData(gameTypeData, match.players);

        await prisma.gameMatch.update({
            where: { id: match.id },
            data: {
                status: 'active',
                startedAt: new Date(),
                gameData: initialGameState
            }
        });

        io.to(roomName).emit('game_started', {
            matchId: match.id,
            gameState: initialGameState,
            gameType: gameTypeData.name,
            duration: gameTypeData.duration
        });

        console.log(`Game started: ${match.id} (${gameTypeData.name})`);
    } catch (error) {
        console.error('Start game match error:', error);
    }
};

const removeFromQueue = (gameType, userId) => {
    if (matchmakingQueues.has(gameType)) {
        const queue = matchmakingQueues.get(gameType);
        const index = queue.findIndex(p => p.userId === userId);
        if (index > -1) {
            queue.splice(index, 1);
        }
    }
};

const handleDisconnect = async (io, socket) => {
    try {
        const userId = socket.userId;
        for (const [gameType, queue] of matchmakingQueues) {
            removeFromQueue(gameType, userId);
        }
        console.log(`Cleaned up matchmaking for disconnected user: ${userId}`);
    } catch (error) {
        console.error('Matchmaking disconnect cleanup error:', error);
    }
};

module.exports = {
    handleMatchmaking,
    handleDisconnect,
    matchmakingQueues
};

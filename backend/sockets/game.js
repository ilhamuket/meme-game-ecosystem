const gameService = require('../services/game');
const socketAuth = require('./auth');
const matchmakingSocket = require('./matchmaking');

/**
 * @desc Handles all real-time game events for a single socket connection.
 * @param {object} io - The Socket.IO server instance.
 * @param {object} socket - The individual socket connection.
 */
const handleGameEvents = (io, socket) => {
    // Listen for a game action from a player
    socket.on('game_action', async (data) => {
        const { matchId, actionType, actionData } = data;
        const userId = socket.userId;

        try {
            // Process the action and get the updated match state
            const updatedMatch = await gameService.processGameAction(
                socket.prisma,
                matchId,
                userId,
                actionType,
                actionData
            );

            // Emit the updated game state to all players in the match room
            const roomName = `game:${matchId}`;
            io.to(roomName).emit('game_update', {
                matchId: updatedMatch.id,
                gameState: updatedMatch.gameData
            });

        } catch (error) {
            console.error('Game action error:', error);
            socket.emit('game_error', { error: 'Failed to process game action' });
        }
    });

    // Listen for game end events (e.g., from a timer or game logic)
    socket.on('end_game', async (data) => {
        const { matchId, winnerId } = data;

        try {
            // End the match and distribute rewards
            const endedMatch = await gameService.endMatch(socket.prisma, matchId, winnerId);

            // Notify all players in the match room that the game has ended
            const roomName = `game:${matchId}`;
            io.to(roomName).emit('game_ended', {
                matchId: endedMatch.id,
                winnerId: endedMatch.winnerId,
                result: endedMatch.gameData.scores // Assuming scores are in gameData
            });

            // Clean up the match room and players' status
            const players = endedMatch.players;
            players.forEach(player => {
                const playerSocket = socketAuth.getUserSocket(io, player.id);
                if (playerSocket) {
                    playerSocket.leave(roomName);
                    socketAuth.updateUserStatus(player.id, 'online', null);
                }
            });

        } catch (error) {
            console.error('End game error:', error);
            socket.emit('game_error', { error: 'Failed to end game' });
        }
    });
};

/**
 * @desc Handles cleanup when a user disconnects while in a game.
 * @param {object} io - The Socket.IO server instance.
 * @param {object} socket - The individual socket connection.
 */
const handleDisconnect = async (io, socket) => {
    try {
        const userId = socket.userId;
        const activeUser = socketAuth.getActiveUser(userId);

        if (activeUser && activeUser.currentGame) {
            const matchId = activeUser.currentGame;
            const roomName = `game:${matchId}`;

            // Notify other players in the game room
            socket.to(roomName).emit('player_disconnected', {
                userId: userId,
                message: `${socket.user.username || socket.user.walletAddress} has disconnected.`
            });

            // You might want to automatically end the game or wait for a timeout here
            // This is a placeholder for that logic
            console.log(`User ${userId} disconnected from game ${matchId}. Other players notified.`);
        }
    } catch (error) {
        console.error('Game disconnect cleanup error:', error);
    }
};

module.exports = {
    handleGameEvents,
    handleDisconnect
};

const { v4: uuidv4 } = require('uuid');

class GameService {
  
  // Create a new game match
  async createMatch(prisma, gameType, options = {}) {
    try {
      const {
        maxPlayers = gameType.maxPlayers,
        creatorId = null,
        players = []
      } = options;
      
      // Calculate total prize pool
      const totalPrize = gameType.entryFee * BigInt(maxPlayers);
      
      // Create match
      const match = await prisma.gameMatch.create({
        data: {
          gameTypeId: gameType.id,
          status: 'waiting',
          maxPlayers,
          currentPlayers: players.length,
          entryFee: gameType.entryFee,
          totalPrize,
          gameData: {}
        }
      });
      
      // Add players if provided
      if (players.length > 0) {
        await this.addPlayersToMatch(prisma, match.id, players);
      }
      
      // Add creator if provided
      if (creatorId && !players.includes(creatorId)) {
        await this.addPlayerToMatch(prisma, match.id, creatorId);
      }
      
      console.log(`Match created: ${match.id} (${gameType.name})`);
      return match;
      
    } catch (error) {
      console.error('Create match error:', error);
      throw error;
    }
  }
  
  // Add player to match
  async addPlayerToMatch(prisma, matchId, userId) {
    try {
      const match = await prisma.gameMatch.findUnique({
        where: { id: matchId },
        include: {
          players: true,
          gameType: true
        }
      });
      
      if (!match) {
        throw new Error('Match not found');
      }
      
      if (match.status !== 'waiting') {
        throw new Error('Match is not accepting players');
      }
      
      if (match.players.length >= match.maxPlayers) {
        throw new Error('Match is full');
      }
      
      // Check if player already in match
      const isAlreadyInMatch = match.players.some(p => p.id === userId);
      if (isAlreadyInMatch) {
        throw new Error('Player already in match');
      }
      
      // Check player balance
      const user = await prisma.user.findUnique({
        where: { id: userId }
      });
      
      if (user.tokenBalance < match.entryFee) {
        throw new Error('Insufficient token balance');
      }
      
      // Add player to match
      await prisma.gameMatch.update({
        where: { id: matchId },
        data: {
          players: {
            connect: { id: userId }
          },
          currentPlayers: {
            increment: 1
          }
        }
      });
      
      // Stake tokens (simplified - in production, use Solana program)
      await prisma.user.update({
        where: { id: userId },
        data: {
          tokenBalance: {
            decrement: match.entryFee
          },
          stakedTokens: {
            increment: match.entryFee
          }
        }
      });
      
      // Create transaction record
      await prisma.transaction.create({
        data: {
          userId,
          gameMatchId: matchId,
          type: 'entry_fee',
          amount: match.entryFee,
          status: 'confirmed'
        }
      });
      
      console.log(`Player ${userId} joined match ${matchId}`);
      
      return match;
      
    } catch (error) {
      console.error('Add player to match error:', error);
      throw error;
    }
  }
  
  // Add multiple players to match
  async addPlayersToMatch(prisma, matchId, userIds) {
    try {
      for (const userId of userIds) {
        await this.addPlayerToMatch(prisma, matchId, userId);
      }
    } catch (error) {
      console.error('Add players to match error:', error);
      throw error;
    }
  }
  
  // Start a match
  async startMatch(prisma, matchId) {
    try {
      const match = await prisma.gameMatch.findUnique({
        where: { id: matchId },
        include: {
          players: true,
          gameType: true
        }
      });
      
      if (!match) {
        throw new Error('Match not found');
      }
      
      if (match.status !== 'waiting') {
        throw new Error('Match cannot be started');
      }
      
      if (match.players.length < match.gameType.minPlayers) {
        throw new Error('Not enough players');
      }
      
      // Initialize game state based on game type
      const gameData = this.initializeGameData(match.gameType, match.players);
      
      // Update match status
      const updatedMatch = await prisma.gameMatch.update({
        where: { id: matchId },
        data: {
          status: 'active',
          startedAt: new Date(),
          gameData
        }
      });
      
      console.log(`Match started: ${matchId}`);
      return updatedMatch;
      
    } catch (error) {
      console.error('Start match error:', error);
      throw error;
    }
  }
  
  // Initialize game data based on game type
  initializeGameData(gameType, players) {
    const playerIds = players.map(p => p.id);
    
    switch (gameType.name) {
      case 'reaction_duel':
        return {
          targets: [],
          currentTarget: null,
          scores: Object.fromEntries(playerIds.map(id => [id, 0])),
          clicks: Object.fromEntries(playerIds.map(id => [id, 0])),
          misses: Object.fromEntries(playerIds.map(id => [id, 0])),
          timeLeft: gameType.duration,
          gamePhase: 'active',
          targetCount: 0,
          maxTargets: gameType.rules.targets || 10
        };
        
      case 'memory_pattern':
        return {
          pattern: [],
          currentRound: 1,
          totalRounds: gameType.rules.rounds || 5,
          scores: Object.fromEntries(playerIds.map(id => [id, 0])),
          playerInputs: Object.fromEntries(playerIds.map(id => [id, []])),
          timeLeft: gameType.duration,
          gamePhase: 'showing_pattern',
          roundStartTime: Date.now()
        };
        
      case 'puzzle_race':
        return {
          puzzles: this.generatePuzzles(gameType.rules),
          completedPuzzles: Object.fromEntries(playerIds.map(id => [id, 0])),
          scores: Object.fromEntries(playerIds.map(id => [id, 0])),
          timeLeft: gameType.duration,
          gamePhase: 'active'
        };
        
      default:
        return {
          scores: Object.fromEntries(playerIds.map(id => [id, 0])),
          timeLeft: gameType.duration,
          gamePhase: 'active'
        };
    }
  }
  
  // Generate puzzles for puzzle race
  generatePuzzles(rules) {
    const puzzles = [];
    const puzzleCount = rules.puzzleCount || 3;
    const types = rules.puzzleTypes || ['sliding'];
    
    for (let i = 0; i < puzzleCount; i++) {
      const type = types[i % types.length];
      puzzles.push({
        id: uuidv4(),
        type,
        difficulty: rules.difficulty || 'medium',
        data: this.generatePuzzleData(type, rules.difficulty)
      });
    }
    
    return puzzles;
  }
  
  // Generate puzzle data based on type
  generatePuzzleData(type, difficulty) {
    switch (type) {
      case 'sliding':
        const size = difficulty === 'easy' ? 3 : difficulty === 'hard' ? 5 : 4;
        return {
          size,
          initial: this.generateSlidingPuzzle(size),
          solution: Array.from({ length: size * size - 1 }, (_, i) => i + 1).concat([0])
        };
        
      case 'matching':
        const pairs = difficulty === 'easy' ? 4 : difficulty === 'hard' ? 8 : 6;
        return {
          pairs,
          cards: this.generateMatchingCards(pairs)
        };
        
      case 'sequence':
        const length = difficulty === 'easy' ? 4 : difficulty === 'hard' ? 8 : 6;
        return {
          sequence: this.generateSequence(length),
          options: this.generateSequenceOptions(length)
        };
        
      default:
        return {};
    }
  }
  
  // Generate sliding puzzle
  generateSlidingPuzzle(size) {
    const solution = Array.from({ length: size * size - 1 }, (_, i) => i + 1).concat([0]);
    const puzzle = [...solution];
    
    // Shuffle puzzle (ensuring solvability)
    for (let i = 0; i < 100; i++) {
      const zeroIndex = puzzle.indexOf(0);
      const neighbors = this.getSlidingPuzzleNeighbors(zeroIndex, size);
      const randomNeighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
      
      // Swap zero with random neighbor
      [puzzle[zeroIndex], puzzle[randomNeighbor]] = [puzzle[randomNeighbor], puzzle[zeroIndex]];
    }
    
    return puzzle;
  }
  
  // Get sliding puzzle neighbors
  getSlidingPuzzleNeighbors(index, size) {
    const neighbors = [];
    const row = Math.floor(index / size);
    const col = index % size;
    
    if (row > 0) neighbors.push(index - size); // Up
    if (row < size - 1) neighbors.push(index + size); // Down
    if (col > 0) neighbors.push(index - 1); // Left
    if (col < size - 1) neighbors.push(index + 1); // Right
    
    return neighbors;
  }
  
  // Generate matching cards
  generateMatchingCards(pairs) {
    const symbols = ['🎮', '🎯', '🎲', '🃏', '🎪', '🎭', '🎨', '🎬', '🎵', '🎤'];
    const cards = [];
    
    for (let i = 0; i < pairs; i++) {
      const symbol = symbols[i % symbols.length];
      cards.push({ id: i * 2, symbol, matched: false });
      cards.push({ id: i * 2 + 1, symbol, matched: false });
    }
    
    // Shuffle cards
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    
    return cards;
  }
  
  // Generate sequence puzzle
  generateSequence(length) {
    const numbers = Array.from({ length: length - 1 }, (_, i) => i + 1);
    const pattern = Math.random() < 0.5 ? 'arithmetic' : 'geometric';
    
    if (pattern === 'arithmetic') {
      const step = Math.floor(Math.random() * 5) + 1;
      return numbers.map(n => n * step);
    } else {
      const base = Math.floor(Math.random() * 3) + 2;
      return numbers.map(n => Math.pow(base, n));
    }
  }
  
  // Generate sequence options
  generateSequenceOptions(length) {
    // This would generate multiple choice options for sequence completion
    return Array.from({ length: 4 }, (_, i) => Math.floor(Math.random() * 100) + 1);
  }
  
  // Process game action
  async processGameAction(prisma, matchId, userId, actionType, actionData) {
    try {
      const match = await prisma.gameMatch.findUnique({
        where: { id: matchId },
        include: {
          gameType: true,
          players: true
        }
      });
      
      if (!match || match.status !== 'active') {
        throw new Error('Invalid match or match not active');
      }
      
      // Verify player is in match
      const isPlayer = match.players.some(p => p.id === userId);
      if (!isPlayer) {
        throw new Error('Player not in match');
      }
      
      // Record action
      await prisma.gameAction.create({
        data: {
          gameMatchId: matchId,
          userId,
          actionType,
          actionData
        }
      });
      
      // Update game state based on action
      const updatedGameData = this.updateGameState(
        match.gameType,
        match.gameData,
        userId,
        actionType,
        actionData
      );
      
      // Update match
      const updatedMatch = await prisma.gameMatch.update({
        where: { id: matchId },
        data: {
          gameData: updatedGameData
        }
      });
      
      return updatedMatch;
      
    } catch (error) {
      console.error('Process game action error:', error);
      throw error;
    }
  }
  
  // Update game state based on action
  updateGameState(gameType, gameData, userId, actionType, actionData) {
    const newGameData = { ...gameData };
    
    switch (gameType.name) {
      case 'reaction_duel':
        if (actionType === 'click_target') {
          newGameData.clicks[userId] = (newGameData.clicks[userId] || 0) + 1;
          
          if (actionData.hit) {
            newGameData.scores[userId] = (newGameData.scores[userId] || 0) + 10;
            if (actionData.timeBonus) {
              newGameData.scores[userId] += Math.floor(actionData.timeBonus);
            }
          } else {
            newGameData.misses[userId] = (newGameData.misses[userId] || 0) + 1;
            newGameData.scores[userId] = Math.max(0, (newGameData.scores[userId] || 0) - 5);
          }
        }
        break;
        
      case 'memory_pattern':
        if (actionType === 'submit_pattern') {
          const correctPattern = newGameData.pattern;
          const userPattern = actionData.pattern;
          
          if (JSON.stringify(correctPattern) === JSON.stringify(userPattern)) {
            newGameData.scores[userId] = (newGameData.scores[userId] || 0) + 20;
            if (actionData.timeBonus) {
              newGameData.scores[userId] += actionData.timeBonus;
            }
          }
        }
        break;
        
      case 'puzzle_race':
        if (actionType === 'complete_puzzle') {
          newGameData.completedPuzzles[userId] = (newGameData.completedPuzzles[userId] || 0) + 1;
          newGameData.scores[userId] = (newGameData.scores[userId] || 0) + 100;
          
          if (actionData.speedBonus) {
            newGameData.scores[userId] += actionData.speedBonus;
          }
        }
        break;
    }
    
    return newGameData;
  }
  
  // End match and distribute rewards
  async endMatch(prisma, matchId, winnerId = null) {
    try {
      const match = await prisma.gameMatch.findUnique({
        where: { id: matchId },
        include: {
          players: true,
          gameType: true
        }
      });
      
      if (!match) {
        throw new Error('Match not found');
      }
      
      // Determine winner if not provided
      if (!winnerId) {
        winnerId = this.determineWinner(match.gameData, match.players);
      }
      
      // Calculate rewards
      const platformFeePercentage = 5; // 5% platform fee
      const totalPot = match.totalPrize;
      const platformFee = totalPot * BigInt(platformFeePercentage) / BigInt(100);
      const winnerReward = totalPot - platformFee;
      
      // Update match
      const endedMatch = await prisma.gameMatch.update({
        where: { id: matchId },
        data: {
          status: 'completed',
          endedAt: new Date(),
          winnerId
        }
      });
      
      // Distribute rewards
      if (winnerId) {
        await this.distributeRewards(prisma, matchId, winnerId, winnerReward, match.players);
      }
      
      console.log(`Match ended: ${matchId}, Winner: ${winnerId}`);
      return endedMatch;
      
    } catch (error) {
      console.error('End match error:', error);
      throw error;
    }
  }
  
  // Determine winner based on game state
  determineWinner(gameData, players) {
    const scores = gameData.scores || {};
    let winner = null;
    let highestScore = -1;
    
    for (const player of players) {
      const score = scores[player.id] || 0;
      if (score > highestScore) {
        highestScore = score;
        winner = player.id;
      }
    }
    
    return winner;
  }
  
  // Distribute rewards to winner
  async distributeRewards(prisma, matchId, winnerId, winnerReward, players) {
    try {
      // Update winner's balance
      await prisma.user.update({
        where: { id: winnerId },
        data: {
          tokenBalance: {
            increment: winnerReward
          },
          stakedTokens: {
            decrement: winnerReward / BigInt(players.length) // Return their stake
          },
          totalWins: {
            increment: 1
          },
          totalEarned: {
            increment: winnerReward
          }
        }
      });
      
      // Update all players' game counts
      for (const player of players) {
        const isWinner = player.id === winnerId;
        
        await prisma.user.update({
          where: { id: player.id },
          data: {
            totalGames: {
              increment: 1
            },
            totalLosses: {
              increment: isWinner ? 0 : 1
            },
            stakedTokens: {
              decrement: winnerReward / BigInt(players.length) // Return stake for losers too
            }
          }
        });
      }
      
      // Create reward transaction
      await prisma.transaction.create({
        data: {
          userId: winnerId,
          gameMatchId: matchId,
          type: 'win_reward',
          amount: winnerReward,
          status: 'confirmed'
        }
      });
      
    } catch (error) {
      console.error('Distribute rewards error:', error);
      throw error;
    }
  }
}

module.exports = new GameService();
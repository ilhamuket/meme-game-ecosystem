const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create game types
  const reactionDuel = await prisma.gameType.upsert({
    where: { name: 'reaction_duel' },
    update: {},
    create: {
      name: 'reaction_duel',
      displayName: 'Reaction Duel',
      description: 'Fast-paced 1v1 reaction game. Click targets faster than your opponent!',
      entryFee: BigInt(10_000_000), // 10 GAME tokens (with 9 decimals)
      winReward: BigInt(20_000_000), // 20 GAME tokens
      maxPlayers: 2,
      minPlayers: 2,
      duration: 60, // 60 seconds
      rules: {
        targets: 10,
        timeLimit: 60,
        targetDuration: 3000, // 3 seconds per target
        scoring: {
          hit: 10,
          miss: -5,
          timeBonus: true
        }
      },
      settings: {
        gameArea: {
          width: 800,
          height: 600
        },
        targetSize: 50,
        colors: ['#ff4444', '#44ff44', '#4444ff', '#ffff44']
      }
    }
  });

  const memoryPattern = await prisma.gameType.upsert({
    where: { name: 'memory_pattern' },
    update: {},
    create: {
      name: 'memory_pattern',
      displayName: 'Memory Pattern',
      description: 'Remember and replicate patterns faster than your opponents!',
      entryFee: BigInt(15_000_000), // 15 GAME tokens
      winReward: BigInt(45_000_000), // 45 GAME tokens (3 players max)
      maxPlayers: 3,
      minPlayers: 2,
      duration: 120, // 2 minutes
      rules: {
        rounds: 5,
        patternLength: {
          start: 3,
          increment: 1
        },
        timePerRound: 20,
        scoring: {
          correct: 20,
          speedBonus: 10,
          perfectRound: 50
        }
      },
      settings: {
        gridSize: 4,
        colors: ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'],
        patternSpeed: 800
      }
    }
  });

  const puzzleRace = await prisma.gameType.upsert({
    where: { name: 'puzzle_race' },
    update: {},
    create: {
      name: 'puzzle_race',
      displayName: 'Puzzle Race',
      description: 'Solve puzzles faster than other players to win!',
      entryFee: BigInt(20_000_000), // 20 GAME tokens
      winReward: BigInt(100_000_000), // 100 GAME tokens (5 players max)
      maxPlayers: 5,
      minPlayers: 2,
      duration: 180, // 3 minutes
      rules: {
        puzzleTypes: ['sliding', 'matching', 'sequence'],
        difficulty: 'medium',
        puzzleCount: 3,
        scoring: {
          completion: 100,
          speedBonus: 50,
          firstPlace: 200
        }
      },
      settings: {
        puzzleSize: '4x4',
        themes: ['numbers', 'colors', 'shapes'],
        hints: {
          enabled: true,
          cost: 10, // points deducted
          maxHints: 2
        }
      }
    }
  });

  // Create system settings
  await prisma.systemSettings.upsert({
    where: { key: 'platform_fee_percentage' },
    update: {},
    create: {
      key: 'platform_fee_percentage',
      value: '5',
      description: 'Platform fee percentage taken from each game'
    }
  });

  await prisma.systemSettings.upsert({
    where: { key: 'min_token_balance' },
    update: {},
    create: {
      key: 'min_token_balance',
      value: '1000000', // 1 GAME token
      description: 'Minimum token balance required to play'
    }
  });

  await prisma.systemSettings.upsert({
    where: { key: 'max_concurrent_games' },
    update: {},
    create: {
      key: 'max_concurrent_games',
      value: '1',
      description: 'Maximum concurrent games per user'
    }
  });

  await prisma.systemSettings.upsert({
    where: { key: 'game_timeout_seconds' },
    update: {},
    create: {
      key: 'game_timeout_seconds',
      value: '300',
      description: 'Game timeout in seconds'
    }
  });

  await prisma.systemSettings.upsert({
    where: { key: 'matchmaking_timeout' },
    update: {},
    create: {
      key: 'matchmaking_timeout',
      value: '60',
      description: 'Matchmaking timeout in seconds'
    }
  });

  console.log('✅ Game types created:');
  console.log(`  - ${reactionDuel.displayName} (${reactionDuel.entryFee / BigInt(1_000_000)} GAME entry)`);
  console.log(`  - ${memoryPattern.displayName} (${memoryPattern.entryFee / BigInt(1_000_000)} GAME entry)`);
  console.log(`  - ${puzzleRace.displayName} (${puzzleRace.entryFee / BigInt(1_000_000)} GAME entry)`);
  
  console.log('✅ System settings configured');
  console.log('🎉 Database seeded successfully!');
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error('❌ Seeding failed:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
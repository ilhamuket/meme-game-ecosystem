# 🎮 P2E Mini-Games Platform

A complete Play-to-Earn gaming platform built on Solana with real-time PvP mini-games, token rewards, and blockchain integration.

![Platform Preview](https://via.placeholder.com/800x400/1a1a2e/eee?text=P2E+Gaming+Platform)

## ✨ Features

### 🎯 Core Features
- **Multiple Mini-Games**: Reaction Duel, Memory Pattern, Puzzle Race
- **Real-time PvP**: Socket.IO powered multiplayer gaming
- **Play-to-Earn**: Win real GAME tokens stored on Solana
- **Wallet Integration**: Phantom, Solflare, and Torus support
- **Leaderboards**: Global and game-specific rankings
- **Secure Authentication**: Wallet-based sign-in with signature verification

### 🎮 Available Games
1. **Reaction Duel** (1v1, 60s) - Click targets faster than your opponent
2. **Memory Pattern** (2-3 players, 2m) - Replicate complex patterns
3. **Puzzle Race** (2-5 players, 3m) - Solve puzzles at lightning speed

### 🔧 Technical Stack
- **Frontend**: React 18, Tailwind CSS, Solana Wallet Adapter
- **Backend**: Node.js, Express, Socket.IO, PostgreSQL, Redis
- **Blockchain**: Solana (SPL Tokens)
- **DevOps**: Docker, Docker Compose
- **Database**: Prisma ORM with PostgreSQL

## 🚀 Quick Start (5 Minutes)

### Prerequisites
- Node.js 18+
- Docker & Docker Compose
- Git

### Option 1: Automated Setup (Recommended)
```bash
# Clone the repository
git clone <your-repo-url>
cd meme-game-ecosystem

# Run the automated setup script
chmod +x setup.sh
./setup.sh

# Follow the prompts to create your token
# The script will handle everything automatically!
```

### Option 2: Manual Setup

1. **Clone and Setup Structure**
```bash
git clone <your-repo-url>
cd meme-game-ecosystem
mkdir -p {token,backend,frontend}
```

2. **Create Environment Files**
```bash
# Copy from artifacts:
# - backend/.env.example -> backend/.env
# - frontend/.env.example -> frontend/.env
```

3. **Create Solana Token**
```bash
cd token
npm install
node create-token.js
# Copy the mint address to your .env files
```

4. **Start Services**
```bash
cd ..
docker-compose up -d
```

## 📁 Project Structure

```
meme-game-ecosystem/
├── token/                    # Solana token creation
│   ├── create-token.js
│   └── package.json
├── backend/                  # Node.js API + Socket.IO
│   ├── server.js
│   ├── routes/              # API endpoints
│   ├── services/            # Business logic
│   ├── sockets/             # Real-time game logic
│   ├── middleware/          # Auth & validation
│   └── prisma/              # Database schema & seeds
├── frontend/                 # React gaming hub
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   ├── pages/           # Page components
│   │   ├── contexts/        # React contexts
│   │   ├── services/        # API services
│   │   └── games/           # Game components
│   └── public/
├── docker-compose.yml       # Service orchestration
└── setup.sh                # Automated setup script
```

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```bash
NODE_ENV=development
DATABASE_URL="postgresql://gameuser:gamepass123@localhost:5432/p2e_games"
REDIS_URL="redis://localhost:6379"
JWT_SECRET="your-jwt-secret-here"
SOLANA_NETWORK=testnet
SOLANA_RPC_URL=https://api.testnet.solana.com
TOKEN_MINT_ADDRESS="your-token-mint-address"
FRONTEND_URL=http://localhost:3000
```

#### Frontend (.env)
```bash
REACT_APP_API_URL=http://localhost:3001
REACT_APP_SOCKET_URL=http://localhost:3002
REACT_APP_SOLANA_NETWORK=testnet
REACT_APP_TOKEN_MINT=your-token-mint-address
```

## 🎮 Game Development

### Adding New Games

1. **Create Game Component**
```bash
mkdir frontend/src/games/YourGame
touch frontend/src/games/YourGame/YourGame.js
```

2. **Add Game Type to Database**
```sql
INSERT INTO game_types (name, display_name, description, entry_fee, win_reward, rules, settings)
VALUES ('your_game', 'Your Game', 'Description', 1000000, 2000000, '{}', '{}');
```

3. **Implement Game Logic**
- Frontend: React component with game UI
- Backend: Socket.IO handlers for real-time gameplay
- Database: Game state management

### Game Architecture Pattern
```javascript
const GameComponent = () => {
  const [gameState, setGameState] = useState('menu');
  const { socket } = useSocket();
  const { sendGameAction } = useGame();
  
  // Game states: menu, searching, playing, result
  // Socket events: find_match, game_action, game_result
  
  return <div className="game-container">{/* Game UI */}</div>;
};
```

## 🪙 Token Economics

### Game Costs & Rewards
| Game | Entry Fee | Max Reward | Duration | Players |
|------|-----------|------------|----------|---------|
| Reaction Duel | 10 GAME | 20 GAME | 60s | 1v1 |
| Memory Pattern | 15 GAME | 45 GAME | 2m | 2-3 |
| Puzzle Race | 20 GAME | 100 GAME | 3m | 2-5 |

### Token Operations
- **Entry Fee**: Automatically staked when joining a game
- **Rewards**: Distributed to winner minus 5% platform fee
- **Balance**: Real-time sync with Solana blockchain
- **Transactions**: All movements recorded on-chain

## 🚀 Deployment

### Development
```bash
# Start databases only
docker-compose up postgres redis -d

# Backend development
cd backend && npm run dev

# Frontend development  
cd frontend && npm start
```

### Production
```bash
# Build production images
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# With SSL (requires nginx configuration)
docker-compose --profile production up -d
```

## 📊 API Endpoints

### Authentication
- `POST /api/auth/generate-message` - Generate login message
- `POST /api/auth/login` - Wallet-based login
- `GET /api/auth/verify` - Verify JWT token
- `POST /api/auth/refresh-balance` - Refresh token balance

### Games
- `GET /api/games/types` - Get all game types
- `GET /api/games/history` - Get user's game history
- `GET /api/games/active` - Get active games
- `POST /api/games/create-match` - Create new match

### Users & Leaderboard
- `GET /api/users/profile` - Get user profile
- `GET /api/leaderboard` - Get leaderboard data

## 🔌 WebSocket Events

### Matchmaking
- `find_match` - Join matchmaking queue
- `leave_queue` - Leave matchmaking queue
- `match_found` - Match found notification
- `game_started` - Game has started

### Gameplay
- `game_action` - Send game action
- `game_update` - Game state update
- `game_ended` - Game finished
- `player_disconnected` - Player left game

## 🛠️ Development

### Adding Features
1. **Backend**: Add routes, services, socket handlers
2. **Frontend**: Create components, update contexts
3. **Database**: Update Prisma schema, create migrations
4. **Tests**: Add unit and integration tests

### Code Style
- ESLint + Prettier for code formatting
- Conventional commits for git messages
- Component-based architecture
- Context for state management

## 🐛 Troubleshooting

### Common Issues

**Token Creation Failed**
```bash
# Solution: Fund wallet with testnet SOL
# Visit: https://faucet.solana.com
```

**Database Connection Error**
```bash
# Solution: Reset database
docker-compose down -v
docker-compose up postgres -d
cd backend && npx prisma migrate reset --force
```

**Frontend Build Error**
```bash
# Solution: Clear node_modules
rm -rf frontend/node_modules
cd frontend && npm install
```

### Debug Commands
```bash
# View logs
docker-compose logs -f [service]

# Reset everything
docker-compose down -v && docker-compose up -d

# Database issues
cd backend && npm run db:reset
```

## 📈 Roadmap

- [ ] **Phase 1**: Core games and basic P2E mechanics ✅
- [ ] **Phase 2**: Tournament system and advanced rewards
- [ ] **Phase 3**: NFT integration and special items
- [ ] **Phase 4**: Mobile app development
- [ ] **Phase 5**: Mainnet deployment and scaling

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: Check the `/docs` folder for detailed guides
- **Issues**: Open an issue on GitHub
- **Discord**: Join our community server
- **Email**: support@p2egaming.com

## 🎉 Acknowledgments

- Solana Foundation for the amazing blockchain
- React and Node.js communities
- Socket.IO for real-time capabilities
- All contributors and testers

---

**Happy Gaming! 🎮✨**

Built with ❤️ by the P2E Gaming Team
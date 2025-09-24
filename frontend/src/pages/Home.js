import React from 'react';
import { Link } from 'react-router-dom';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useAuth } from '../contexts/AuthContext';
import { 
  Play, 
  Trophy, 
  Users, 
  Zap, 
  Shield, 
  Coins,
  Target,
  Brain,
  Puzzle,
  TrendingUp
} from 'lucide-react';

const Home = () => {
  const { connected } = useWallet();
  const { user, isAuthenticated } = useAuth();

  const features = [
    {
      icon: <Zap className="h-8 w-8 text-yellow-400" />,
      title: "Lightning Fast Games",
      description: "Quick 1-3 minute games perfect for any schedule"
    },
    {
      icon: <Shield className="h-8 w-8 text-green-400" />,
      title: "Secure Blockchain",
      description: "Built on Solana for fast, secure transactions"
    },
    {
      icon: <Coins className="h-8 w-8 text-blue-400" />,
      title: "Play-to-Earn",
      description: "Win real tokens that you own and control"
    },
    {
      icon: <Users className="h-8 w-8 text-purple-400" />,
      title: "Real-time PvP",
      description: "Compete against real players worldwide"
    }
  ];

  const games = [
    {
      icon: <Target className="h-12 w-12 text-red-400" />,
      name: "Reaction Duel",
      description: "Test your reflexes in fast-paced clicking battles",
      entryFee: "10 GAME",
      maxReward: "20 GAME",
      duration: "60s",
      players: "1v1",
      path: "/game/reaction-duel"
    },
    {
      icon: <Brain className="h-12 w-12 text-pink-400" />,
      name: "Memory Pattern",
      description: "Remember and replicate complex patterns",
      entryFee: "15 GAME",
      maxReward: "45 GAME",
      duration: "2m",
      players: "2-3",
      path: "/game/memory-pattern"
    },
    {
      icon: <Puzzle className="h-12 w-12 text-indigo-400" />,
      name: "Puzzle Race",
      description: "Solve puzzles faster than your opponents",
      entryFee: "20 GAME",
      maxReward: "100 GAME",
      duration: "3m",
      players: "2-5",
      path: "/game/puzzle-race"
    }
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600/20 to-blue-600/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              Play. Win. <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-500">Earn.</span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 mb-8 max-w-3xl mx-auto">
              Join the ultimate P2E gaming platform powered by Solana. 
              Compete in skill-based mini-games and earn real tokens.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              {!connected ? (
                <>
                  <WalletMultiButton className="!bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 !rounded-lg !py-3 !px-8 !text-lg !font-semibold" />
                  <p className="text-gray-400">Connect your wallet to start playing</p>
                </>
              ) : isAuthenticated ? (
                <div className="flex flex-col sm:flex-row gap-4">
                  <Link
                    to="/dashboard"
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-8 py-3 rounded-lg font-semibold flex items-center gap-2 transition-all duration-200"
                  >
                    <Play className="h-5 w-5" />
                    Go to Dashboard
                  </Link>
                  <Link
                    to="/games"
                    className="bg-gray-800 hover:bg-gray-700 text-white px-8 py-3 rounded-lg font-semibold border border-gray-600 transition-all duration-200"
                  >
                    Browse Games
                  </Link>
                </div>
              ) : (
                <div className="bg-yellow-600/20 border border-yellow-600/50 rounded-lg p-4">
                  <p className="text-yellow-300">Authenticating wallet...</p>
                </div>
              )}
            </div>

            {/* User Stats */}
            {isAuthenticated && user && (
              <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <div className="text-2xl font-bold text-white">{user.totalGames}</div>
                  <div className="text-gray-400 text-sm">Games Played</div>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <div className="text-2xl font-bold text-green-400">{user.totalWins}</div>
                  <div className="text-gray-400 text-sm">Wins</div>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <div className="text-2xl font-bold text-yellow-400">
                    {(Number(user.tokenBalance) / Math.pow(10, 9)).toFixed(0)}
                  </div>
                  <div className="text-gray-400 text-sm">GAME Tokens</div>
                </div>
                <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700">
                  <div className="text-2xl font-bold text-blue-400">
                    {user.totalGames > 0 ? ((user.totalWins / user.totalGames) * 100).toFixed(1) : 0}%
                  </div>
                  <div className="text-gray-400 text-sm">Win Rate</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 bg-gray-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Why Choose Our Platform?
            </h2>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              Experience the future of gaming with blockchain technology, 
              real ownership, and skill-based competition.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center">
                <div className="bg-gray-800 rounded-full w-20 h-20 flex items-center justify-center mx-auto mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-300">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Games Section */}
      <div className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Featured Games
            </h2>
            <p className="text-xl text-gray-300 max-w-3xl mx-auto">
              Choose from our collection of skill-based mini-games. 
              Each game offers different rewards and challenges.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {games.map((game, index) => (
              <div key={index} className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-purple-500 transition-all duration-300 group">
                <div className="flex items-center justify-center mb-4">
                  {game.icon}
                </div>
                
                <h3 className="text-2xl font-bold text-white mb-3 text-center">
                  {game.name}
                </h3>
                
                <p className="text-gray-300 mb-6 text-center">
                  {game.description}
                </p>

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="text-center">
                    <div className="text-sm text-gray-400">Entry Fee</div>
                    <div className="text-lg font-semibold text-yellow-400">{game.entryFee}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-gray-400">Max Reward</div>
                    <div className="text-lg font-semibold text-green-400">{game.maxReward}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-gray-400">Duration</div>
                    <div className="text-lg font-semibold text-blue-400">{game.duration}</div>
                  </div>
                  <div className="text-center">
                    <div className="text-sm text-gray-400">Players</div>
                    <div className="text-lg font-semibold text-purple-400">{game.players}</div>
                  </div>
                </div>

                <Link
                  to={connected && isAuthenticated ? game.path : '#'}
                  className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold transition-all duration-200 ${
                    connected && isAuthenticated
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white'
                      : 'bg-gray-700 text-gray-400 cursor-not-allowed'
                  }`}
                  onClick={(e) => {
                    if (!connected || !isAuthenticated) {
                      e.preventDefault();
                    }
                  }}
                >
                  <Play className="h-5 w-5" />
                  {connected && isAuthenticated ? 'Play Now' : 'Connect Wallet'}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="py-20 bg-gray-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Platform Statistics
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-purple-400 mb-2">1,000+</div>
              <div className="text-xl text-gray-300">Active Players</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-green-400 mb-2">50,000+</div>
              <div className="text-xl text-gray-300">Games Played</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-yellow-400 mb-2">1M+</div>
              <div className="text-xl text-gray-300">Tokens Distributed</div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            Ready to Start Earning?
          </h2>
          <p className="text-xl text-gray-300 mb-8">
            Join thousands of players already earning real tokens through skill-based gaming.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {!connected ? (
              <WalletMultiButton className="!bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 !rounded-lg !py-4 !px-8 !text-lg !font-semibold" />
            ) : (
              <Link
                to={isAuthenticated ? "/games" : "#"}
                className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-8 py-4 rounded-lg font-semibold text-lg flex items-center gap-2 transition-all duration-200"
              >
                <Trophy className="h-6 w-6" />
                Start Playing
              </Link>
            )}
            <Link
              to="/leaderboard"
              className="bg-gray-800 hover:bg-gray-700 text-white px-8 py-4 rounded-lg font-semibold text-lg border border-gray-600 flex items-center gap-2 transition-all duration-200"
            >
              <TrendingUp className="h-6 w-6" />
              View Leaderboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Home;
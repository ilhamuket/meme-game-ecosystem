import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useGame } from '../contexts/GameContext';
import { useSocket } from '../contexts/SocketContext';
import { 
  Play, 
  Trophy, 
  Coins, 
  Clock, 
  Users, 
  TrendingUp,
  Target,
  Brain,
  Puzzle,
  RefreshCw,
  Wifi,
  WifiOff
} from 'lucide-react';
import toast from 'react-hot-toast';

const Dashboard = () => {
  const { user, formatTokenAmount, refreshBalance } = useAuth();
  const { gameTypes, gameHistory, loadGameHistory, calculateWinRate } = useGame();
  const { connected: socketConnected } = useSocket();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshingBalance, setRefreshingBalance] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      await loadGameHistory(1, 5); // Load recent games
      // You can add more data loading here
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshBalance = async () => {
    setRefreshingBalance(true);
    try {
      await refreshBalance();
      toast.success('Balance refreshed');
    } catch (error) {
      toast.error('Failed to refresh balance');
    } finally {
      setRefreshingBalance(false);
    }
  };

  const gameIcons = {
    'reaction_duel': <Target className="h-8 w-8 text-red-400" />,
    'memory_pattern': <Brain className="h-8 w-8 text-pink-400" />,
    'puzzle_race': <Puzzle className="h-8 w-8 text-indigo-400" />
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-700 rounded w-1/4 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-800 rounded-lg"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="h-96 bg-gray-800 rounded-lg"></div>
            <div className="h-96 bg-gray-800 rounded-lg"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Dashboard</h1>
          <p className="text-gray-400 mt-1">
            Welcome back, {user?.username || 'Gamer'}!
          </p>
        </div>
        
        {/* Connection Status */}
        <div className="flex items-center space-x-2">
          {socketConnected ? (
            <div className="flex items-center space-x-2 text-green-400">
              <Wifi className="h-5 w-5" />
              <span className="text-sm">Connected</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-red-400">
              <WifiOff className="h-5 w-5" />
              <span className="text-sm">Disconnected</span>
            </div>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {/* Token Balance */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Token Balance</p>
              <p className="text-2xl font-bold text-yellow-400">
                {formatTokenAmount(user?.tokenBalance || '0')}
              </p>
              <p className="text-xs text-gray-500">GAME tokens</p>
            </div>
            <div className="flex flex-col items-center space-y-2">
              <Coins className="h-8 w-8 text-yellow-400" />
              <button
                onClick={handleRefreshBalance}
                disabled={refreshingBalance}
                className="text-xs text-gray-400 hover:text-white transition-colors"
              >
                <RefreshCw className={`h-3 w-3 ${refreshingBalance ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Games Played */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Games Played</p>
              <p className="text-2xl font-bold text-white">{user?.totalGames || 0}</p>
            </div>
            <Play className="h-8 w-8 text-blue-400" />
          </div>
        </div>

        {/* Win Rate */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Win Rate</p>
              <p className="text-2xl font-bold text-green-400">
                {calculateWinRate(user?.totalWins || 0, user?.totalGames || 0)}%
              </p>
            </div>
            <Trophy className="h-8 w-8 text-green-400" />
          </div>
        </div>

        {/* Total Earned */}
        <div className="card p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-400">Total Earned</p>
              <p className="text-2xl font-bold text-purple-400">
                {formatTokenAmount(user?.totalEarned || '0')}
              </p>
            </div>
            <TrendingUp className="h-8 w-8 text-purple-400" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Quick Play */}
        <div className="card p-6">
          <h2 className="text-xl font-bold text-white mb-4 flex items-center">
            <Play className="h-5 w-5 mr-2" />
            Quick Play
          </h2>
          
          <div className="space-y-4">
            {gameTypes.map((gameType) => (
              <Link
                key={gameType.id}
                to={`/game/${gameType.name.replace('_', '-')}`}
                className="flex items-center justify-between p-4 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors group"
              >
                <div className="flex items-center space-x-3">
                  {gameIcons[gameType.name] || <Play className="h-8 w-8 text-blue-400" />}
                  <div>
                    <h3 className="font-semibold text-white group-hover:text-purple-300">
                      {gameType.displayName}
                    </h3>
                    <p className="text-sm text-gray-400">
                      {formatTokenAmount(gameType.entryFee)} GAME entry
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-green-400">
                    Win {formatTokenAmount(gameType.winReward)}
                  </p>
                  <p className="text-xs text-gray-500">
                    {gameType.duration}s • {gameType.minPlayers}-{gameType.maxPlayers} players
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent Games */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white flex items-center">
              <Clock className="h-5 w-5 mr-2" />
              Recent Games
            </h2>
            <Link
              to="/profile"
              className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
            >
              View all
            </Link>
          </div>

          {gameHistory.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <Play className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No games played yet</p>
              <p className="text-sm">Start your first game to see results here!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {gameHistory.slice(0, 5).map((game) => (
                <div key={game.id} className="flex items-center justify-between p-3 bg-gray-700 rounded-lg">
                  <div className="flex items-center space-x-3">
                    {gameIcons[game.gameType.name] || <Play className="h-5 w-5 text-blue-400" />}
                    <div>
                      <p className="font-medium text-white">{game.gameType.displayName}</p>
                      <p className="text-sm text-gray-400">
                        {new Date(game.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      game.isWinner
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {game.isWinner ? 'Won' : 'Lost'}
                    </span>
                    <p className="text-sm text-gray-400 mt-1">
                      {game.playerCount} players
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/games"
          className="card card-hover p-6 text-center group"
        >
          <Gamepad2 className="h-8 w-8 text-purple-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
          <h3 className="font-semibold text-white mb-1">Browse Games</h3>
          <p className="text-sm text-gray-400">Explore all available games</p>
        </Link>

        <Link
          to="/leaderboard"
          className="card card-hover p-6 text-center group"
        >
          <Trophy className="h-8 w-8 text-yellow-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
          <h3 className="font-semibold text-white mb-1">Leaderboard</h3>
          <p className="text-sm text-gray-400">See top players</p>
        </Link>

        <Link
          to="/profile"
          className="card card-hover p-6 text-center group"
        >
          <Users className="h-8 w-8 text-blue-400 mx-auto mb-2 group-hover:scale-110 transition-transform" />
          <h3 className="font-semibold text-white mb-1">Your Profile</h3>
          <p className="text-sm text-gray-400">View detailed stats</p>
        </Link>
      </div>
    </div>
  );
};

export default Dashboard;
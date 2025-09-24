import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useGame } from '../contexts/GameContext';
import { 
  Target, 
  Brain, 
  Puzzle, 
  Play, 
  Users, 
  Clock, 
  Coins,
  Trophy,
  Filter,
  Search,
  TrendingUp
} from 'lucide-react';

const Games = () => {
  const { isAuthenticated, formatTokenAmount, canAffordGame } = useAuth();
  const { gameTypes, loading } = useGame();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [sortBy, setSortBy] = useState('popular');

  const gameIcons = {
    'reaction_duel': <Target className="h-12 w-12 text-red-400" />,
    'memory_pattern': <Brain className="h-12 w-12 text-pink-400" />,
    'puzzle_race': <Puzzle className="h-12 w-12 text-indigo-400" />
  };

  const getGamePath = (gameType) => {
    return `/game/${gameType.name.replace('_', '-')}`;
  };

  const filteredGames = gameTypes.filter(game => {
    const matchesSearch = game.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         game.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = selectedFilter === 'all' || 
                         (selectedFilter === 'affordable' && canAffordGame(game.name)) ||
                         (selectedFilter === 'quick' && game.duration <= 120) ||
                         (selectedFilter === 'multiplayer' && game.maxPlayers > 2);
    
    return matchesSearch && matchesFilter;
  });

  const sortedGames = [...filteredGames].sort((a, b) => {
    switch (sortBy) {
      case 'duration':
        return a.duration - b.duration;
      case 'entry_fee':
        return Number(a.entryFee) - Number(b.entryFee);
      case 'reward':
        return Number(b.winReward) - Number(a.winReward);
      default:
        return a.displayName.localeCompare(b.displayName);
    }
  });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto py-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-700 rounded w-1/4 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-96 bg-gray-800 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-6">
      {/* Header */}
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-white mb-4">Game Arena</h1>
        <p className="text-xl text-gray-300 max-w-2xl mx-auto">
          Choose your challenge! Each game offers unique rewards and tests different skills.
        </p>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col lg:flex-row gap-4 mb-8">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search games..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
          />
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="h-5 w-5 text-gray-400" />
          <select
            value={selectedFilter}
            onChange={(e) => setSelectedFilter(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
          >
            <option value="all">All Games</option>
            <option value="affordable">I Can Afford</option>
            <option value="quick">Quick Games</option>
            <option value="multiplayer">Multiplayer</option>
          </select>
        </div>

        {/* Sort */}
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-gray-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 text-white focus:border-purple-500 focus:outline-none"
          >
            <option value="popular">Popular</option>
            <option value="duration">Duration</option>
            <option value="entry_fee">Entry Fee</option>
            <option value="reward">Highest Reward</option>
          </select>
        </div>
      </div>

      {/* Games Grid */}
      {sortedGames.length === 0 ? (
        <div className="text-center py-12">
          <div className="flex justify-center mb-4">
            <Search className="h-16 w-16 text-gray-500" />
          </div>
          <h3 className="text-xl font-semibold text-gray-400 mb-2">No games found</h3>
          <p className="text-gray-500">Try adjusting your search or filters</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {sortedGames.map((game) => {
            const canAfford = canAffordGame(game.name);
            
            return (
              <div key={game.id} className="card card-hover p-6 group">
                {/* Game Icon */}
                <div className="flex justify-center mb-4">
                  {gameIcons[game.name] || <Play className="h-12 w-12 text-blue-400" />}
                </div>

                {/* Game Info */}
                <h3 className="text-2xl font-bold text-white text-center mb-3">
                  {game.displayName}
                </h3>
                
                <p className="text-gray-300 text-center mb-6 min-h-[3rem]">
                  {game.description}
                </p>

                {/* Game Stats */}
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Coins className="h-4 w-4 text-yellow-400 mr-1" />
                    </div>
                    <div className="text-sm text-gray-400">Entry Fee</div>
                    <div className="text-lg font-semibold text-yellow-400">
                      {formatTokenAmount(game.entryFee)}
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Trophy className="h-4 w-4 text-green-400 mr-1" />
                    </div>
                    <div className="text-sm text-gray-400">Max Reward</div>
                    <div className="text-lg font-semibold text-green-400">
                      {formatTokenAmount(game.winReward)}
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Clock className="h-4 w-4 text-blue-400 mr-1" />
                    </div>
                    <div className="text-sm text-gray-400">Duration</div>
                    <div className="text-lg font-semibold text-blue-400">
                      {Math.floor(game.duration / 60)}:{(game.duration % 60).toString().padStart(2, '0')}
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="flex items-center justify-center mb-1">
                      <Users className="h-4 w-4 text-purple-400 mr-1" />
                    </div>
                    <div className="text-sm text-gray-400">Players</div>
                    <div className="text-lg font-semibold text-purple-400">
                      {game.minPlayers === game.maxPlayers ? 
                        game.maxPlayers : 
                        `${game.minPlayers}-${game.maxPlayers}`
                      }
                    </div>
                  </div>
                </div>

                {/* Difficulty & Rules Preview */}
                <div className="mb-6">
                  <div className="bg-gray-700 rounded-lg p-3">
                    <div className="text-xs text-gray-400 mb-1">Quick Info</div>
                    <div className="text-sm text-white">
                      {game.name === 'reaction_duel' && `Hit ${game.rules.targets || 10} targets as fast as possible`}
                      {game.name === 'memory_pattern' && `${game.rules.rounds || 5} rounds of pattern memory`}
                      {game.name === 'puzzle_race' && `Solve ${game.rules.puzzleCount || 3} puzzles quickly`}
                    </div>
                  </div>
                </div>

                {/* Play Button */}
                <Link
                  to={isAuthenticated ? getGamePath(game) : '#'}
                  className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-semibold transition-all duration-200 ${
                    !isAuthenticated
                      ? 'bg-gray-700 text-gray-400 cursor-not-allowed'
                      : canAfford
                      ? 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white group-hover:shadow-lg group-hover:shadow-purple-500/25'
                      : 'bg-red-600/50 text-red-300 cursor-not-allowed'
                  }`}
                  onClick={(e) => {
                    if (!isAuthenticated || !canAfford) {
                      e.preventDefault();
                    }
                  }}
                >
                  <Play className="h-5 w-5" />
                  {!isAuthenticated 
                    ? 'Connect Wallet' 
                    : canAfford 
                    ? 'Play Now' 
                    : 'Insufficient Balance'
                  }
                </Link>

                {/* Affordability Indicator */}
                {isAuthenticated && (
                  <div className={`mt-2 text-center text-xs ${
                    canAfford ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {canAfford ? '✓ You can afford this game' : '✗ Need more GAME tokens'}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Game Rules Section */}
      <div className="mt-16 bg-gray-800 rounded-xl p-8 border border-gray-700">
        <h2 className="text-2xl font-bold text-white mb-6 text-center">How to Play</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <Target className="h-12 w-12 text-red-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Reaction Duel</h3>
            <p className="text-gray-300 text-sm">
              Click targets as they appear on screen. Speed and accuracy both matter. 
              Hit bonus points for quick reactions!
            </p>
          </div>
          
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <Brain className="h-12 w-12 text-pink-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Memory Pattern</h3>
            <p className="text-gray-300 text-sm">
              Watch the pattern sequence, then replicate it exactly. 
              Patterns get longer each round. Perfect memory wins!
            </p>
          </div>
          
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <Puzzle className="h-12 w-12 text-indigo-400" />
            </div>
            <h3 className="text-lg font-semibold text-white mb-2">Puzzle Race</h3>
            <p className="text-gray-300 text-sm">
              Solve sliding puzzles, matching games, and sequences. 
              First to complete all puzzles wins the pot!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Games;
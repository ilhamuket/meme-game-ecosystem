import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame } from '../../contexts/GameContext';
import { useSocket } from '../../contexts/SocketContext';
import { useAuth } from '../../contexts/AuthContext';
import { 
  Target, 
  Clock, 
  Users, 
  Play, 
  Square, 
  Trophy,
  Home,
  RotateCcw
} from 'lucide-react';
import toast from 'react-hot-toast';

const ReactionDuel = () => {
  const navigate = useNavigate();
  const { 
    startMatchmaking, 
    stopMatchmaking, 
    sendGameAction,
    getGameStatus,
    getTimeRemaining,
    matchmaking,
    gameState,
    currentMatch,
    getGameType
  } = useGame();
  
  const { connected } = useSocket();
  const { user, canAffordGame, formatTokenAmount } = useAuth();
  
  const [localGameState, setLocalGameState] = useState({
    targets: [],
    score: 0,
    clicks: 0,
    misses: 0,
    timeLeft: 0
  });
  const [gameArea, setGameArea] = useState({ width: 800, height: 600 });
  const gameAreaRef = useRef(null);

  const gameType = getGameType('reaction_duel');
  const status = getGameStatus();

  // Update game area size on mount and resize
  useEffect(() => {
    const updateGameAreaSize = () => {
      if (gameAreaRef.current) {
        const rect = gameAreaRef.current.getBoundingClientRect();
        setGameArea({ width: rect.width, height: rect.height });
      }
    };

    updateGameAreaSize();
    window.addEventListener('resize', updateGameAreaSize);
    return () => window.removeEventListener('resize', updateGameAreaSize);
  }, []);

  // Handle game state updates
  useEffect(() => {
    if (gameState && gameState.gameType === 'reaction_duel') {
      const state = gameState.state;
      const userId = user?.id;
      
      setLocalGameState({
        targets: state.targets || [],
        score: state.scores?.[userId] || 0,
        clicks: state.clicks?.[userId] || 0,
        misses: state.misses?.[userId] || 0,
        timeLeft: getTimeRemaining()
      });
    }
  }, [gameState, user?.id, getTimeRemaining]);

  // Timer update
  useEffect(() => {
    if (status === 'playing') {
      const interval = setInterval(() => {
        const timeLeft = getTimeRemaining();
        setLocalGameState(prev => ({ ...prev, timeLeft }));
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [status, getTimeRemaining]);

  const handleStartMatchmaking = () => {
    if (!connected) {
      toast.error('Not connected to server');
      return;
    }

    if (!canAffordGame('reaction_duel')) {
      toast.error('Insufficient token balance');
      return;
    }

    startMatchmaking('reaction_duel');
  };

  const handleStopMatchmaking = () => {
    stopMatchmaking();
  };

  const handleTargetClick = useCallback((targetIndex, event) => {
    if (status !== 'playing') return;

    event.preventDefault();
    event.stopPropagation();

    const target = localGameState.targets[targetIndex];
    if (!target) return;

    const clickTime = Date.now();
    const targetAge = clickTime - target.spawnTime;
    const maxTargetLife = 3000; // 3 seconds
    const hit = targetAge <= maxTargetLife;
    
    // Calculate time bonus
    let timeBonus = 0;
    if (hit) {
      const timeRatio = 1 - (targetAge / maxTargetLife);
      timeBonus = Math.floor(timeRatio * 5); // Up to 5 bonus points
    }

    // Send game action
    sendGameAction('click_target', {
      targetIndex,
      hit,
      timeBonus,
      clickTime,
      targetAge
    });

    // Update local state immediately for responsiveness
    setLocalGameState(prev => ({
      ...prev,
      clicks: prev.clicks + 1,
      score: hit ? prev.score + 10 + timeBonus : Math.max(0, prev.score - 5),
      misses: hit ? prev.misses : prev.misses + 1
    }));

  }, [status, localGameState.targets, sendGameAction]);

  const handleGameAreaClick = useCallback((event) => {
    if (status !== 'playing') return;
    
    // Clicked on empty area (miss)
    sendGameAction('click_target', {
      targetIndex: -1,
      hit: false,
      timeBonus: 0,
      clickTime: Date.now(),
      targetAge: 0
    });

    setLocalGameState(prev => ({
      ...prev,
      clicks: prev.clicks + 1,
      misses: prev.misses + 1,
      score: Math.max(0, prev.score - 5)
    }));
  }, [status, sendGameAction]);

  const renderMenuState = () => (
    <div className="text-center space-y-6">
      <div className="flex justify-center">
        <Target className="h-20 w-20 text-red-400" />
      </div>
      
      <h1 className="text-4xl font-bold text-white">Reaction Duel</h1>
      <p className="text-xl text-gray-300 max-w-2xl">
        Test your reflexes in fast-paced clicking battles! Click targets as fast as you can to beat your opponent.
      </p>

      {gameType && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl mx-auto">
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-lg font-bold text-yellow-400">
              {formatTokenAmount(gameType.entryFee)}
            </div>
            <div className="text-sm text-gray-400">Entry Fee</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-lg font-bold text-green-400">
              {formatTokenAmount(gameType.winReward)}
            </div>
            <div className="text-sm text-gray-400">Max Reward</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-lg font-bold text-blue-400">60s</div>
            <div className="text-sm text-gray-400">Duration</div>
          </div>
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="text-lg font-bold text-purple-400">1v1</div>
            <div className="text-sm text-gray-400">Players</div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <button
          onClick={handleStartMatchmaking}
          disabled={!connected || matchmaking.isSearching}
          className="btn-primary flex items-center gap-2 text-lg py-3 px-8 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Play className="h-5 w-5" />
          {matchmaking.isSearching ? 'Searching...' : 'Find Match'}
        </button>
        
        <button
          onClick={() => navigate('/games')}
          className="btn-secondary flex items-center gap-2 text-lg py-3 px-8"
        >
          <Home className="h-5 w-5" />
          Back to Games
        </button>
      </div>

      {!canAffordGame('reaction_duel') && (
        <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-4 max-w-md mx-auto">
          <p className="text-red-300">
            Insufficient balance. You need {gameType ? formatTokenAmount(gameType.entryFee) : '10'} GAME tokens to play.
          </p>
        </div>
      )}
    </div>
  );

  const renderSearchingState = () => (
    <div className="text-center space-y-6">
      <div className="flex justify-center">
        <Users className="h-20 w-20 text-blue-400 animate-pulse" />
      </div>
      
      <h2 className="text-3xl font-bold text-white">Finding Opponent...</h2>
      <p className="text-gray-300">
        Queue Position: {matchmaking.queuePosition} | 
        Estimated Wait: {Math.ceil(matchmaking.estimatedWait / 1000)}s
      </p>

      <div className="w-64 h-2 bg-gray-800 rounded-full mx-auto overflow-hidden">
        <div className="h-full bg-gradient-to-r from-blue-600 to-purple-600 rounded-full animate-pulse"></div>
      </div>

      <button
        onClick={handleStopMatchmaking}
        className="btn-secondary flex items-center gap-2 mx-auto"
      >
        <Square className="h-4 w-4" />
        Cancel Search
      </button>
    </div>
  );

  const renderGameState = () => (
    <div className="space-y-4">
      {/* Game UI */}
      <div className="flex items-center justify-between">
        {/* Score */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-2xl font-bold text-white">{localGameState.score}</div>
          <div className="text-sm text-gray-400">Score</div>
        </div>

        {/* Timer */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className={`text-3xl font-bold ${
            localGameState.timeLeft <= 10 ? 'text-red-400 animate-pulse' : 'text-yellow-400'
          }`}>
            {localGameState.timeLeft}
          </div>
          <div className="text-sm text-gray-400">Time Left</div>
        </div>

        {/* Stats */}
        <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="text-lg font-bold text-green-400">
            {localGameState.clicks > 0 ? ((localGameState.score / localGameState.clicks) * 100 / 10).toFixed(1) : 0}%
          </div>
          <div className="text-sm text-gray-400">Accuracy</div>
        </div>
      </div>

      {/* Game Area */}
      <div 
        ref={gameAreaRef}
        className="game-area h-96 md:h-[500px] cursor-crosshair"
        onClick={handleGameAreaClick}
      >
        {localGameState.targets.map((target, index) => (
          <div
            key={target.id || index}
            className="game-target animate-ping"
            style={{
              left: `${(target.x / gameArea.width) * 100}%`,
              top: `${(target.y / gameArea.height) * 100}%`,
              backgroundColor: target.color || '#ef4444',
              transform: 'translate(-50%, -50%)'
            }}
            onClick={(e) => handleTargetClick(index, e)}
          />
        ))}
        
        {localGameState.targets.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-500">
            <Target className="h-16 w-16 opacity-30" />
          </div>
        )}
      </div>

      {/* Game Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-white">{localGameState.clicks}</div>
          <div className="text-sm text-gray-400">Total Clicks</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-green-400">{localGameState.clicks - localGameState.misses}</div>
          <div className="text-sm text-gray-400">Hits</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-red-400">{localGameState.misses}</div>
          <div className="text-sm text-gray-400">Misses</div>
        </div>
      </div>
    </div>
  );

  const renderGameEndState = () => {
    const result = gameState?.result;
    const isWinner = result?.isWinner;
    
    return (
      <div className="text-center space-y-6">
        <div className="flex justify-center">
          <Trophy className={`h-20 w-20 ${isWinner ? 'text-yellow-400' : 'text-gray-400'}`} />
        </div>
        
        <h2 className={`text-4xl font-bold ${isWinner ? 'text-green-400' : 'text-red-400'}`}>
          {isWinner ? 'Victory!' : 'Defeat!'}
        </h2>
        
        <div className="bg-gray-800 rounded-lg p-6 max-w-md mx-auto border border-gray-700">
          <h3 className="text-xl font-semibold text-white mb-4">Final Score</h3>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-400">Your Score:</span>
              <span className="text-white font-bold">{localGameState.score}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Total Clicks:</span>
              <span className="text-white">{localGameState.clicks}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Accuracy:</span>
              <span className="text-white">
                {localGameState.clicks > 0 ? 
                  (((localGameState.clicks - localGameState.misses) / localGameState.clicks) * 100).toFixed(1) : 0
                }%
              </span>
            </div>
            {isWinner && result?.reward && (
              <div className="flex justify-between border-t border-gray-600 pt-2 mt-2">
                <span className="text-green-400">Reward:</span>
                <span className="text-green-400 font-bold">
                  +{formatTokenAmount(result.reward)} GAME
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleStartMatchmaking}
            disabled={!connected}
            className="btn-success flex items-center gap-2"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          
          <button
            onClick={() => navigate('/dashboard')}
            className="btn-secondary flex items-center gap-2"
          >
            <Home className="h-4 w-4" />
            Dashboard
          </button>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (status) {
      case 'searching':
        return renderSearchingState();
      case 'match_found':
        return (
          <div className="text-center space-y-6">
            <div className="flex justify-center">
              <Users className="h-20 w-20 text-green-400" />
            </div>
            <h2 className="text-3xl font-bold text-white">Match Found!</h2>
            <p className="text-gray-300">Preparing game...</p>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto"></div>
          </div>
        );
      case 'playing':
        return renderGameState();
      case 'game_ended':
        return renderGameEndState();
      default:
        return renderMenuState();
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-6">
      <div className="min-h-screen-75 flex flex-col justify-center">
        {renderContent()}
      </div>
    </div>
  );
};

export default ReactionDuel;
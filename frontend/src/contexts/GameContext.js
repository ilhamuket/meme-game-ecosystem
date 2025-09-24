import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';
import apiService from '../services/api';
import toast from 'react-hot-toast';

const GameContext = createContext();

export const GameProvider = ({ children }) => {
  const [gameTypes, setGameTypes] = useState([]);
  const [currentMatch, setCurrentMatch] = useState(null);
  const [gameState, setGameState] = useState(null);
  const [matchmaking, setMatchmaking] = useState({
    isSearching: false,
    gameType: null,
    queuePosition: 0,
    estimatedWait: 0
  });
  const [gameHistory, setGameHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  const { socket, connected, on, off } = useSocket();
  const { user, isAuthenticated } = useAuth();

  // Load game types on mount
  useEffect(() => {
    if (isAuthenticated) {
      loadGameTypes();
      loadGameHistory();
    }
  }, [isAuthenticated]);

  // Socket event handlers
  useEffect(() => {
    if (!connected || !socket) return;

    // Matchmaking events
    const handleMatchmakingJoined = (data) => {
      setMatchmaking({
        isSearching: true,
        gameType: data.gameType,
        queuePosition: data.queuePosition,
        estimatedWait: data.estimatedWait
      });
    };

    const handleMatchmakingLeft = () => {
      setMatchmaking({
        isSearching: false,
        gameType: null,
        queuePosition: 0,
        estimatedWait: 0
      });
    };

    const handleQueueStatusUpdate = (data) => {
      setMatchmaking(prev => ({
        ...prev,
        queuePosition: data.userPosition,
        estimatedWait: data.estimatedWait
      }));
    };

    const handleMatchFound = (data) => {
      setCurrentMatch(data);
      setMatchmaking(prev => ({ ...prev, isSearching: false }));
    };

    const handleGameStarted = (data) => {
      setGameState({
        matchId: data.matchId,
        gameType: data.gameType,
        state: data.gameState,
        duration: data.duration,
        status: 'active',
        startTime: Date.now()
      });
    };

    const handleGameUpdate = (data) => {
      setGameState(prev => prev ? {
        ...prev,
        state: data.gameState,
        lastUpdate: Date.now()
      } : null);
    };

    const handleGameEnded = (data) => {
      setGameState(prev => prev ? {
        ...prev,
        status: 'ended',
        result: data,
        endTime: Date.now()
      } : null);
      
      // Clear match after a delay
      setTimeout(() => {
        setCurrentMatch(null);
        setGameState(null);
        loadGameHistory(); // Refresh history
      }, 5000);
    };

    // Register event listeners
    on('matchmaking_joined', handleMatchmakingJoined);
    on('matchmaking_left', handleMatchmakingLeft);
    on('queue_status_update', handleQueueStatusUpdate);
    on('match_found', handleMatchFound);
    on('game_started', handleGameStarted);
    on('game_update', handleGameUpdate);
    on('game_ended', handleGameEnded);

    // Cleanup
    return () => {
      off('matchmaking_joined', handleMatchmakingJoined);
      off('matchmaking_left', handleMatchmakingLeft);
      off('queue_status_update', handleQueueStatusUpdate);
      off('match_found', handleMatchFound);
      off('game_started', handleGameStarted);
      off('game_update', handleGameUpdate);
      off('game_ended', handleGameEnded);
    };
  }, [connected, socket, on, off]);

  // Load game types
  const loadGameTypes = async () => {
    try {
      const response = await apiService.getGameTypes();
      setGameTypes(response.gameTypes || []);
    } catch (error) {
      console.error('Failed to load game types:', error);
      toast.error('Failed to load game types');
    }
  };

  // Load game history
  const loadGameHistory = async (page = 1, limit = 20) => {
    try {
      setLoading(true);
      const response = await apiService.getGameHistory({ page, limit });
      if (page === 1) {
        setGameHistory(response.matches || []);
      } else {
        setGameHistory(prev => [...prev, ...(response.matches || [])]);
      }
      return response.pagination;
    } catch (error) {
      console.error('Failed to load game history:', error);
      toast.error('Failed to load game history');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Get game type by name
  const getGameType = (name) => {
    return gameTypes.find(gt => gt.name === name);
  };

  // Check if user can afford a game
  const canAffordGame = (gameTypeName) => {
    const gameType = getGameType(gameTypeName);
    if (!gameType || !user) return false;
    
    return BigInt(user.tokenBalance) >= BigInt(gameType.entryFee);
  };

  // Start matchmaking
  const startMatchmaking = useCallback((gameType, maxPlayers = null) => {
    if (!connected) {
      toast.error('Not connected to server');
      return false;
    }

    if (matchmaking.isSearching) {
      toast.error('Already searching for a match');
      return false;
    }

    const gameTypeData = getGameType(gameType);
    if (!gameTypeData) {
      toast.error('Invalid game type');
      return false;
    }

    if (!canAffordGame(gameType)) {
      toast.error('Insufficient token balance');
      return false;
    }

    socket.emit('find_match', { 
      gameType, 
      maxPlayers: maxPlayers || gameTypeData.maxPlayers 
    });
    
    return true;
  }, [connected, matchmaking.isSearching, socket, canAffordGame]);

  // Stop matchmaking
  const stopMatchmaking = useCallback(() => {
    if (!connected || !matchmaking.isSearching) return false;

    socket.emit('leave_queue', { gameType: matchmaking.gameType });
    return true;
  }, [connected, matchmaking, socket]);

  // Send game action
  const sendGameAction = useCallback((actionType, actionData) => {
    if (!connected || !gameState) {
      console.warn('Cannot send game action: not connected or no active game');
      return false;
    }

    socket.emit('game_action', {
      matchId: gameState.matchId,
      actionType,
      actionData,
      timestamp: Date.now()
    });

    return true;
  }, [connected, gameState, socket]);

  // Get active games
  const getActiveGames = async () => {
    try {
      const response = await apiService.getActiveGames();
      return response.activeMatches || [];
    } catch (error) {
      console.error('Failed to get active games:', error);
      return [];
    }
  };

  // Get match details
  const getMatchDetails = async (matchId) => {
    try {
      const response = await apiService.getMatchDetails(matchId);
      return response.match;
    } catch (error) {
      console.error('Failed to get match details:', error);
      throw error;
    }
  };

  // Get game statistics
  const getGameStats = async () => {
    try {
      const response = await apiService.getGameStats();
      return response.stats;
    } catch (error) {
      console.error('Failed to get game stats:', error);
      throw error;
    }
  };

  // Format token amount for display
  const formatTokenAmount = (amount) => {
    const tokens = Number(amount) / Math.pow(10, 9);
    return tokens.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  };

  // Calculate win rate
  const calculateWinRate = (wins, total) => {
    if (total === 0) return 0;
    return ((wins / total) * 100).toFixed(1);
  };

  // Get game status
  const getGameStatus = () => {
    if (matchmaking.isSearching) return 'searching';
    if (currentMatch && !gameState) return 'match_found';
    if (gameState?.status === 'active') return 'playing';
    if (gameState?.status === 'ended') return 'game_ended';
    return 'idle';
  };

  // Get time remaining in current game
  const getTimeRemaining = () => {
    if (!gameState || gameState.status !== 'active') return 0;
    
    const elapsed = (Date.now() - gameState.startTime) / 1000;
    const remaining = Math.max(0, gameState.duration - elapsed);
    return Math.ceil(remaining);
  };

  const value = {
    // State
    gameTypes,
    currentMatch,
    gameState,
    matchmaking,
    gameHistory,
    loading,
    
    // Actions
    startMatchmaking,
    stopMatchmaking,
    sendGameAction,
    loadGameHistory,
    
    // Data fetching
    getActiveGames,
    getMatchDetails,
    getGameStats,
    
    // Utilities
    getGameType,
    canAffordGame,
    formatTokenAmount,
    calculateWinRate,
    getGameStatus,
    getTimeRemaining,
    
    // Computed state
    isInGame: gameState?.status === 'active',
    isSearching: matchmaking.isSearching,
    hasActiveMatch: !!currentMatch
  };

  return (
    <GameContext.Provider value={value}>
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};

export default GameContext;
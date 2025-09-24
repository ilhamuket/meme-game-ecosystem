import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import apiService from '../services/api';
import toast from 'react-hot-toast';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);
  const [reconnecting, setReconnecting] = useState(false);
  
  const { token, isAuthenticated } = useAuth();
  const eventListeners = useRef(new Map());

  useEffect(() => {
    if (isAuthenticated && token) {
      connectSocket();
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [isAuthenticated, token]);

  const connectSocket = () => {
    if (socket?.connected) return;

    try {
      const socketUrl = apiService.getSocketUrl();
      
      const newSocket = io(socketUrl, {
        auth: {
          token: token
        },
        transports: ['websocket', 'polling'],
        upgrade: true,
        rememberUpgrade: true,
        timeout: 20000,
        forceNew: true
      });

      // Connection event handlers
      newSocket.on('connect', () => {
        console.log('Socket connected:', newSocket.id);
        setConnected(true);
        setConnectionError(null);
        setReconnecting(false);
        toast.success('Connected to game server');
      });

      newSocket.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason);
        setConnected(false);
        
        if (reason === 'io server disconnect') {
          // Server initiated disconnect, don't show error
          toast.info('Disconnected from server');
        } else if (reason !== 'client namespace disconnect') {
          // Unexpected disconnect
          setConnectionError('Connection lost');
          toast.error('Connection lost');
        }
      });

      newSocket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        setConnectionError(error.message);
        setConnected(false);
        
        if (error.message.includes('Authentication')) {
          toast.error('Authentication failed');
        } else {
          toast.error('Failed to connect to game server');
        }
      });

      newSocket.on('reconnect', (attemptNumber) => {
        console.log('Socket reconnected after', attemptNumber, 'attempts');
        setReconnecting(false);
        toast.success('Reconnected to game server');
      });

      newSocket.on('reconnecting', (attemptNumber) => {
        console.log('Socket reconnecting, attempt:', attemptNumber);
        setReconnecting(true);
        if (attemptNumber === 1) {
          toast.loading('Reconnecting to server...', { id: 'reconnecting' });
        }
      });

      newSocket.on('reconnect_failed', () => {
        console.error('Socket reconnection failed');
        setReconnecting(false);
        setConnectionError('Reconnection failed');
        toast.error('Failed to reconnect to server');
        toast.dismiss('reconnecting');
      });

      // Game event handlers
      setupGameEventHandlers(newSocket);

      setSocket(newSocket);

    } catch (error) {
      console.error('Socket connection setup failed:', error);
      setConnectionError(error.message);
      toast.error('Failed to setup connection');
    }
  };

  const disconnectSocket = () => {
    if (socket) {
      console.log('Disconnecting socket...');
      socket.disconnect();
      setSocket(null);
      setConnected(false);
      setConnectionError(null);
      setReconnecting(false);
      eventListeners.current.clear();
    }
  };

  const setupGameEventHandlers = (socket) => {
    // Matchmaking events
    socket.on('matchmaking_joined', (data) => {
      console.log('Joined matchmaking:', data);
      toast.success(`Joined ${data.gameType} queue`);
    });

    socket.on('matchmaking_left', (data) => {
      console.log('Left matchmaking:', data);
      toast.info('Left matchmaking queue');
    });

    socket.on('matchmaking_error', (data) => {
      console.error('Matchmaking error:', data);
      toast.error(data.error || 'Matchmaking failed');
    });

    socket.on('queue_status_update', (data) => {
      console.log('Queue status:', data);
      // This will be handled by game components
    });

    socket.on('match_found', (data) => {
      console.log('Match found:', data);
      toast.success('Match found! Preparing game...');
    });

    socket.on('match_starting', (data) => {
      console.log('Match starting:', data);
      toast.success('Game starting in 3 seconds!');
    });

    // Game events
    socket.on('game_started', (data) => {
      console.log('Game started:', data);
      toast.success('Game has started!');
    });

    socket.on('game_ended', (data) => {
      console.log('Game ended:', data);
      const message = data.winnerId ? 
        (data.isWinner ? 'Congratulations! You won!' : 'Game over. Better luck next time!') :
        'Game ended in a draw';
      
      if (data.isWinner) {
        toast.success(message);
      } else {
        toast.info(message);
      }
    });

    socket.on('game_update', (data) => {
      console.log('Game update:', data);
      // This will be handled by game components
    });

    socket.on('player_action', (data) => {
      console.log('Player action:', data);
      // This will be handled by game components
    });

    socket.on('player_disconnected', (data) => {
      console.log('Player disconnected:', data);
      toast.warning(`Player ${data.username || data.walletAddress} disconnected`);
    });

    // User events
    socket.on('user_connected', (data) => {
      console.log('User connected:', data);
      // Optional: show notification for friends
    });

    socket.on('user_disconnected', (data) => {
      console.log('User disconnected:', data);
      // Optional: show notification for friends
    });

    // Error handling
    socket.on('error', (error) => {
      console.error('Socket error:', error);
      toast.error(error.message || 'Socket error occurred');
    });
  };

  // Event subscription management
  const on = (event, handler) => {
    if (!socket) return;
    
    socket.on(event, handler);
    
    // Store handler for cleanup
    if (!eventListeners.current.has(event)) {
      eventListeners.current.set(event, new Set());
    }
    eventListeners.current.get(event).add(handler);
  };

  const off = (event, handler) => {
    if (!socket) return;
    
    socket.off(event, handler);
    
    // Remove from stored handlers
    if (eventListeners.current.has(event)) {
      eventListeners.current.get(event).delete(handler);
    }
  };

  const emit = (event, data) => {
    if (!socket || !connected) {
      console.warn('Socket not connected, cannot emit:', event);
      toast.error('Not connected to server');
      return false;
    }
    
    socket.emit(event, data);
    return true;
  };

  // Matchmaking helpers
  const findMatch = (gameType, maxPlayers) => {
    return emit('find_match', { gameType, maxPlayers });
  };

  const leaveQueue = (gameType) => {
    return emit('leave_queue', { gameType });
  };

  const getQueueStatus = (gameType) => {
    return emit('queue_status', { gameType });
  };

  // Game action helpers
  const sendGameAction = (actionType, actionData) => {
    return emit('game_action', { actionType, actionData });
  };

  const joinGameRoom = (matchId) => {
    return emit('join_game', { matchId });
  };

  const leaveGameRoom = (matchId) => {
    return emit('leave_game', { matchId });
  };

  // Connection management
  const reconnect = () => {
    if (socket) {
      socket.connect();
    } else {
      connectSocket();
    }
  };

  const value = {
    // State
    socket,
    connected,
    connectionError,
    reconnecting,
    
    // Event management
    on,
    off,
    emit,
    
    // Matchmaking
    findMatch,
    leaveQueue,
    getQueueStatus,
    
    // Game actions
    sendGameAction,
    joinGameRoom,
    leaveGameRoom,
    
    // Connection management
    reconnect,
    disconnect: disconnectSocket
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export default SocketContext;
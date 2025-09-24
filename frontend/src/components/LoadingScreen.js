import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { Gamepad2, Loader2 } from 'lucide-react';

const LoadingScreen = () => {
  const { loading: authLoading } = useAuth();
  const { reconnecting } = useSocket();

  if (!authLoading && !reconnecting) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="text-center space-y-4">
        {/* Logo */}
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl flex items-center justify-center animate-pulse">
            <Gamepad2 className="h-8 w-8 text-white" />
          </div>
        </div>

        {/* Loading Spinner */}
        <div className="flex justify-center">
          <Loader2 className="h-8 w-8 text-purple-500 animate-spin" />
        </div>

        {/* Loading Text */}
        <div className="space-y-2">
          <h3 className="text-xl font-semibold text-white">
            {authLoading && 'Initializing...'}
            {reconnecting && 'Reconnecting...'}
          </h3>
          <p className="text-gray-400">
            {authLoading && 'Setting up your gaming experience'}
            {reconnecting && 'Connecting to game server'}
          </p>
        </div>

        {/* Loading Bar */}
        <div className="w-64 h-2 bg-gray-800 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-purple-600 to-blue-600 rounded-full animate-pulse"></div>
        </div>
      </div>
    </div>
  );
};

export default LoadingScreen;
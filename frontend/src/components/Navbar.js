import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { 
  Home, 
  Gamepad2, 
  Trophy, 
  User, 
  LayoutDashboard, 
  Menu, 
  X,
  Wifi,
  WifiOff,
  Coins
} from 'lucide-react';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const { user, isAuthenticated, formatTokenAmount } = useAuth();
  const { connected: socketConnected } = useSocket();

  const navigation = [
    { name: 'Home', href: '/', icon: Home },
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, requireAuth: true },
    { name: 'Games', href: '/games', icon: Gamepad2 },
    { name: 'Leaderboard', href: '/leaderboard', icon: Trophy },
    { name: 'Profile', href: '/profile', icon: User, requireAuth: true },
  ];

  const filteredNavigation = navigation.filter(item => 
    !item.requireAuth || isAuthenticated
  );

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-gray-900/95 backdrop-blur-lg border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link to="/" className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg flex items-center justify-center">
                <Gamepad2 className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white hidden sm:block">
                P2E Gaming
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              {filteredNavigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`flex items-center space-x-1 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200 ${
                      isActive(item.href)
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* User Info & Connection Status */}
          <div className="hidden md:flex items-center space-x-4">
            {/* Socket Connection Status */}
            <div className="flex items-center space-x-1">
              {socketConnected ? (
                <Wifi className="h-4 w-4 text-green-400" />
              ) : (
                <WifiOff className="h-4 w-4 text-red-400" />
              )}
              <span className={`text-xs ${socketConnected ? 'text-green-400' : 'text-red-400'}`}>
                {socketConnected ? 'Connected' : 'Offline'}
              </span>
            </div>

            {/* Token Balance */}
            {isAuthenticated && user && (
              <div className="flex items-center space-x-1 bg-gray-800 rounded-lg px-3 py-2">
                <Coins className="h-4 w-4 text-yellow-400" />
                <span className="text-sm font-semibold text-yellow-400">
                  {formatTokenAmount(user.tokenBalance)}
                </span>
                <span className="text-xs text-gray-400">GAME</span>
              </div>
            )}

            {/* Wallet Button */}
            <WalletMultiButton className="!bg-gradient-to-r !from-purple-600 !to-blue-600 hover:!from-purple-700 hover:!to-blue-700 !rounded-lg !font-semibold !transition-all !duration-200 !text-sm !py-2 !px-4" />
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-white hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
            >
              {isOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div className="md:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 bg-gray-900 border-t border-gray-800">
            {filteredNavigation.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md text-base font-medium transition-colors duration-200 ${
                    isActive(item.href)
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                  onClick={() => setIsOpen(false)}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
            
            {/* Mobile User Info */}
            <div className="pt-4 pb-3 border-t border-gray-700">
              {/* Socket Connection Status */}
              <div className="flex items-center space-x-2 px-3 py-2">
                {socketConnected ? (
                  <Wifi className="h-4 w-4 text-green-400" />
                ) : (
                  <WifiOff className="h-4 w-4 text-red-400" />
                )}
                <span className={`text-sm ${socketConnected ? 'text-green-400' : 'text-red-400'}`}>
                  {socketConnected ? 'Connected to server' : 'Disconnected'}
                </span>
              </div>

              {/* Token Balance */}
              {isAuthenticated && user && (
                <div className="flex items-center space-x-2 px-3 py-2 bg-gray-800 rounded-lg mx-3 my-2">
                  <Coins className="h-4 w-4 text-yellow-400" />
                  <span className="text-sm font-semibold text-yellow-400">
                    {formatTokenAmount(user.tokenBalance)} GAME
                  </span>
                </div>
              )}

              {/* Mobile Wallet Button */}
              <div className="px-3 py-2">
                <WalletMultiButton className="!w-full !bg-gradient-to-r !from-purple-600 !to-blue-600 hover:!from-purple-700 hover:!to-blue-700 !rounded-lg !font-semibold !transition-all !duration-200" />
              </div>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
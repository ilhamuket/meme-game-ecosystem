import React, { createContext, useState, useEffect, useCallback } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import toast from 'react-hot-toast';
import apiService from '../services/api';
import solanaService from '../services/solana';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  
  const { wallet, publicKey, signMessage, connected, disconnect } = useWallet();

  // Auto-login on wallet connection
  useEffect(() => {
    if (connected && publicKey && !user) {
      handleWalletLogin();
    }
  }, [connected, publicKey]);

  // Initialize auth state
  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      if (token) {
        const response = await apiService.verifyToken();
        if (response.success) {
          setUser(response.user);
        } else {
          // Token invalid, clear it
          localStorage.removeItem('auth_token');
          setToken(null);
        }
      }
    } catch (error) {
      console.error('Auth initialization failed:', error);
      localStorage.removeItem('auth_token');
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  const handleWalletLogin = async () => {
    if (!wallet || !publicKey || !signMessage) {
      toast.error('Wallet not properly connected');
      return;
    }

    try {
      setLoading(true);
      
      // Generate login message
      const messageResponse = await apiService.generateLoginMessage(publicKey.toString());
      const { message } = messageResponse;
      
      // Sign message
      const encodedMessage = new TextEncoder().encode(message);
      const signature = await signMessage(encodedMessage);
      
      // Convert signature to base58
      const bs58 = await import('bs58');
      const signatureBase58 = bs58.default.encode(signature);
      
      // Login with signature
      const loginResponse = await apiService.login({
        walletAddress: publicKey.toString(),
        signature: signatureBase58,
        message: message
      });
      
      if (loginResponse.success) {
        setUser(loginResponse.user);
        setToken(loginResponse.token);
        localStorage.setItem('auth_token', loginResponse.token);
        
        toast.success(`Welcome back, ${loginResponse.user.username || 'Gamer'}!`);
      } else {
        throw new Error(loginResponse.error || 'Login failed');
      }
      
    } catch (error) {
      console.error('Wallet login failed:', error);
      toast.error(error.message || 'Login failed');
      
      // Disconnect wallet on login failure
      if (disconnect) {
        await disconnect();
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = useCallback(async () => {
    try {
      setLoading(true);
      
      // Call logout API
      await apiService.logout();
      
      // Clear local state
      setUser(null);
      setToken(null);
      localStorage.removeItem('auth_token');
      
      // Disconnect wallet
      if (disconnect) {
        await disconnect();
      }
      
      toast.success('Logged out successfully');
      
    } catch (error) {
      console.error('Logout failed:', error);
      toast.error('Logout failed');
    } finally {
      setLoading(false);
    }
  }, [disconnect]);

  const refreshBalance = useCallback(async () => {
    if (!user) return;
    
    try {
      const response = await apiService.refreshBalance();
      if (response.success) {
        setUser(prev => ({
          ...prev,
          tokenBalance: response.tokenBalance
        }));
        return response.tokenBalance;
      }
    } catch (error) {
      console.error('Balance refresh failed:', error);
      toast.error('Failed to refresh balance');
    }
    
    return user.tokenBalance;
  }, [user]);

  const updateProfile = useCallback(async (profileData) => {
    if (!user) return;
    
    try {
      const response = await apiService.updateProfile(profileData);
      if (response.success) {
        setUser(prev => ({ ...prev, ...response.user }));
        toast.success('Profile updated successfully');
        return true;
      }
    } catch (error) {
      console.error('Profile update failed:', error);
      toast.error('Failed to update profile');
    }
    
    return false;
  }, [user]);

  const checkTokenBalance = useCallback(async () => {
    if (!publicKey) return 0;
    
    try {
      const balance = await solanaService.getTokenBalance(publicKey.toString());
      return balance;
    } catch (error) {
      console.error('Token balance check failed:', error);
      return 0;
    }
  }, [publicKey]);

  const canAffordGame = useCallback((entryFee) => {
    if (!user) return false;
    return BigInt(user.tokenBalance) >= BigInt(entryFee);
  }, [user]);

  const formatTokenAmount = useCallback((amount) => {
    const tokens = Number(amount) / Math.pow(10, 9); // 9 decimals
    return tokens.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }, []);

  const value = {
    // State
    user,
    loading,
    token,
    isAuthenticated: !!user,
    
    // Wallet info
    walletAddress: publicKey?.toString(),
    walletConnected: connected,
    
    // Actions
    login: handleWalletLogin,
    logout,
    refreshBalance,
    updateProfile,
    checkTokenBalance,
    
    // Utilities
    canAffordGame,
    formatTokenAmount
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
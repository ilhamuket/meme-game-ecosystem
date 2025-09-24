import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Wallet Provider
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import {
   PhantomWalletAdapter,
   SolflareWalletAdapter,
   TorusWalletAdapter,
} from '@solana/wallet-adapter-wallets';
import { clusterApiUrl } from '@solana/web3.js';

// Context Providers
import { AuthProvider } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { GameProvider } from './contexts/GameContext';

// Components
import Navbar from './components/Navbar';
import LoadingScreen from './components/LoadingScreen';

// Pages
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Games from './pages/Games';
import Leaderboard from './pages/Leaderboard';
import Profile from './pages/Profile';

// Game Components
import ReactionDuel from './games/ReactionDuel/ReactionDuel';
import MemoryPattern from './games/MemoryPattern/MemoryPattern';
import PuzzleRace from './games/PuzzleRace/PuzzleRace';

// Styles
import './App.css';
import '@solana/wallet-adapter-react-ui/styles.css';

function App() {
 // Solana network configuration
 const network = process.env.REACT_APP_SOLANA_NETWORK === 'mainnet' ?
   WalletAdapterNetwork.Mainnet : WalletAdapterNetwork.Devnet;
  const endpoint = React.useMemo(() => clusterApiUrl(network), [network]);
  // Wallet adapters
 const wallets = React.useMemo(() => [
   new PhantomWalletAdapter(),
   new SolflareWalletAdapter({ network }),
   new TorusWalletAdapter(),
 ], [network]);

 return (
   <ConnectionProvider endpoint={endpoint}>
     <WalletProvider wallets={wallets} autoConnect>
       <WalletModalProvider>
         <AuthProvider>
           <SocketProvider>
             <GameProvider>
               <Router>
                 <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
                   <Navbar />
                  
                   <main className="container mx-auto px-4 py-8">
                     <Routes>
                       <Route path="/" element={<Home />} />
                       <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                       <Route path="/games" element={<Games />} />
                       <Route path="/leaderboard" element={<Leaderboard />} />
                       <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                      
                       {/* Game Routes */}
                       <Route path="/game/reaction-duel" element={<ProtectedRoute><ReactionDuel /></ProtectedRoute>} />
                       <Route path="/game/memory-pattern" element={<ProtectedRoute><MemoryPattern /></ProtectedRoute>} />
                       <Route path="/game/puzzle-race" element={<ProtectedRoute><PuzzleRace /></ProtectedRoute>} />
                      
                       {/* Fallback */}
                       <Route path="*" element={<Navigate to="/" replace />} />
                     </Routes>
                   </main>
                  
                   {/* Global Components */}
                   <Toaster
                     position="top-right"
                     toastOptions={{
                       duration: 4000,
                       style: {
                         background: '#1f2937',
                         color: '#f9fafb',
                         border: '1px solid #374151'
                       },
                       success: {
                         iconTheme: {
                           primary: '#10b981',
                           secondary: '#f9fafb'
                       }
                       },
                       error: {
                         iconTheme: {
                           primary: '#ef4444',
                           secondary: '#f9fafb'
                         }
                       }
                     }}
                 />
                 <LoadingScreen />
                 </div>
               </Router>
             </GameProvider>
           </SocketProvider>
         </AuthProvider>
       </WalletModalProvider>
     </WalletProvider>
   </ConnectionProvider>
 );
}

// Protected Route Component
const ProtectedRoute = ({ children }) => {
 const { user, loading } = React.useContext(AuthProvider);
  if (loading) {
   return <LoadingScreen />;
 }
  if (!user) {
   return <Navigate to="/" replace />;
 }
  return children;
};

export default App;

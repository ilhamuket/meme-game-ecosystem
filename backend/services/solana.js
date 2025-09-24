const {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  sendAndConfirmTransaction,
  clusterApiUrl,
  Keypair
} = require('@solana/web3.js');

const {
  getOrCreateAssociatedTokenAccount,
  transfer,
  getAccount,
  TOKEN_PROGRAM_ID
} = require('@solana/spl-token');

const bs58 = require('bs58');
const nacl = require('tweetnacl');

class SolanaService {
  constructor() {
    this.connection = new Connection(
      process.env.SOLANA_RPC_URL || clusterApiUrl('devnet'),
      'confirmed'
    );
    this.tokenMintAddress = new PublicKey(process.env.TOKEN_MINT_ADDRESS || '11111111111111111111111111111111');
    this.decimals = 9; // Standard for SPL tokens
  }

  // Verify signature for wallet authentication
  async verifySignature(walletAddress, signature, message) {
    try {
      const publicKey = new PublicKey(walletAddress);
      const messageBytes = new TextEncoder().encode(message);
      const signatureBytes = bs58.decode(signature);
      
      // Verify the signature
      const isValid = nacl.sign.detached.verify(
        messageBytes,
        signatureBytes,
        publicKey.toBytes()
      );
      
      return isValid;
    } catch (error) {
      console.error('Error verifying signature:', error);
      return false;
    }
  }

  // Get token balance for a wallet address
  async getTokenBalance(walletAddress) {
    try {
      const publicKey = new PublicKey(walletAddress);
      
      // Get associated token account
      const associatedTokenAddress = await this.getAssociatedTokenAddress(publicKey);
      
      // Check if account exists
      const accountInfo = await this.connection.getAccountInfo(associatedTokenAddress);
      if (!accountInfo) {
        return 0; // Account doesn't exist, balance is 0
      }
      
      // Get token account info
      const tokenAccount = await getAccount(this.connection, associatedTokenAddress);
      
      return Number(tokenAccount.amount);
    } catch (error) {
      console.error('Error getting token balance:', error);
      return 0;
    }
  }

  // Get associated token address
  async getAssociatedTokenAddress(ownerPublicKey) {
    const { getAssociatedTokenAddress } = require('@solana/spl-token');
    
    return await getAssociatedTokenAddress(
      this.tokenMintAddress,
      ownerPublicKey
    );
  }

  // Transfer tokens between accounts (for game rewards)
  async transferTokens(fromWallet, toWalletAddress, amount) {
    try {
      const toPublicKey = new PublicKey(toWalletAddress);
      
      // Get or create associated token accounts
      const fromTokenAccount = await getOrCreateAssociatedTokenAccount(
        this.connection,
        fromWallet,
        this.tokenMintAddress,
        fromWallet.publicKey
      );
      
      const toTokenAccount = await getOrCreateAssociatedTokenAccount(
        this.connection,
        fromWallet,
        this.tokenMintAddress,
        toPublicKey
      );
      
      // Transfer tokens
      const signature = await transfer(
        this.connection,
        fromWallet,
        fromTokenAccount.address,
        toTokenAccount.address,
        fromWallet.publicKey,
        amount
      );
      
      // Wait for confirmation
      await this.connection.confirmTransaction(signature);
      
      return {
        success: true,
        signature,
        amount,
        from: fromTokenAccount.address.toBase58(),
        to: toTokenAccount.address.toBase58()
      };
    } catch (error) {
      console.error('Error transferring tokens:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Create a game escrow transaction (simplified version)
  async createGameEscrow(playerWallets, entryFee) {
    try {
      // In a real implementation, this would create a program-derived address
      // that holds the tokens until game completion
      
      const escrowKeypair = Keypair.generate();
      const totalAmount = entryFee * playerWallets.length;
      
      const transaction = new Transaction();
      
      // Add instructions for each player to transfer to escrow
      for (const wallet of playerWallets) {
        const playerPublicKey = new PublicKey(wallet);
        const playerTokenAccount = await this.getAssociatedTokenAddress(playerPublicKey);
        const escrowTokenAccount = await this.getAssociatedTokenAddress(escrowKeypair.publicKey);
        
        // In a real implementation, you would use a Solana program
        // This is a simplified version for demonstration
      }
      
      return {
        success: true,
        escrowAddress: escrowKeypair.publicKey.toBase58(),
        totalAmount
      };
    } catch (error) {
      console.error('Error creating game escrow:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Distribute game rewards
  async distributeRewards(winnerWallet, loserWallets, entryFee, platformFeePercentage = 5) {
    try {
      const totalPot = entryFee * (loserWallets.length + 1);
      const platformFee = Math.floor(totalPot * platformFeePercentage / 100);
      const winnerReward = totalPot - platformFee;
      
      // In a real implementation, this would be handled by a Solana program
      // that automatically distributes rewards based on game results
      
      return {
        success: true,
        winnerReward,
        platformFee,
        totalPot,
        distribution: {
          winner: winnerWallet,
          amount: winnerReward
        }
      };
    } catch (error) {
      console.error('Error distributing rewards:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // Check if wallet has sufficient balance for game entry
  async canAffordGame(walletAddress, entryFee) {
    try {
      const balance = await this.getTokenBalance(walletAddress);
      return balance >= entryFee;
    } catch (error) {
      console.error('Error checking game affordability:', error);
      return false;
    }
  }

  // Get transaction history for a wallet
  async getTransactionHistory(walletAddress, limit = 10) {
    try {
      const publicKey = new PublicKey(walletAddress);
      
      // Get recent transactions
      const signatures = await this.connection.getSignaturesForAddress(
        publicKey,
        { limit }
      );
      
      const transactions = [];
      
      for (const signatureInfo of signatures) {
        const transaction = await this.connection.getTransaction(signatureInfo.signature);
        
        if (transaction) {
          transactions.push({
            signature: signatureInfo.signature,
            slot: signatureInfo.slot,
            timestamp: signatureInfo.blockTime,
            status: signatureInfo.err ? 'failed' : 'success',
            fee: transaction.meta?.fee || 0
          });
        }
      }
      
      return transactions;
    } catch (error) {
      console.error('Error getting transaction history:', error);
      return [];
    }
  }

  // Validate wallet address format
  isValidWalletAddress(address) {
    try {
      new PublicKey(address);
      return true;
    } catch {
      return false;
    }
  }

  // Get network info
  getNetworkInfo() {
    return {
      network: process.env.SOLANA_NETWORK || 'devnet',
      rpcUrl: process.env.SOLANA_RPC_URL || clusterApiUrl('devnet'),
      tokenMint: this.tokenMintAddress.toBase58(),
      decimals: this.decimals
    };
  }

  // Format token amount for display (convert from lamports to human-readable)
  formatTokenAmount(lamports) {
    return lamports / Math.pow(10, this.decimals);
  }

  // Convert human-readable amount to lamports
  toTokenLamports(amount) {
    return Math.floor(amount * Math.pow(10, this.decimals));
  }
}

module.exports = new SolanaService();
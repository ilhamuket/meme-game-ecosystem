import { Connection, PublicKey, clusterApiUrl } from '@solana/web3.js';
import { getAssociatedTokenAddress, getAccount } from '@solana/spl-token';

class SolanaService {
  constructor() {
    const network = process.env.REACT_APP_SOLANA_NETWORK || 'devnet';
    this.connection = new Connection(
      process.env.REACT_APP_SOLANA_RPC_URL || clusterApiUrl(network),
      'confirmed'
    );
    
    const mintAddress = process.env.REACT_APP_TOKEN_MINT;
    this.tokenMint = mintAddress ? new PublicKey(mintAddress) : null;
    this.decimals = 9; // Standard SPL token decimals
  }

  // Get token balance for a wallet address
  async getTokenBalance(walletAddress) {
    try {
      if (!this.tokenMint) {
        console.warn('Token mint address not configured');
        return 0;
      }

      const publicKey = new PublicKey(walletAddress);
      
      // Get associated token account address
      const associatedTokenAddress = await getAssociatedTokenAddress(
        this.tokenMint,
        publicKey
      );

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

  // Get SOL balance for a wallet address
  async getSolBalance(walletAddress) {
    try {
      const publicKey = new PublicKey(walletAddress);
      const balance = await this.connection.getBalance(publicKey);
      return balance / 1e9; // Convert lamports to SOL
    } catch (error) {
      console.error('Error getting SOL balance:', error);
      return 0;
    }
  }

  // Get token account address for a wallet
  async getTokenAccountAddress(walletAddress) {
    try {
      if (!this.tokenMint) {
        throw new Error('Token mint address not configured');
      }

      const publicKey = new PublicKey(walletAddress);
      return await getAssociatedTokenAddress(this.tokenMint, publicKey);
    } catch (error) {
      console.error('Error getting token account address:', error);
      throw error;
    }
  }

  // Check if a token account exists
  async tokenAccountExists(walletAddress) {
    try {
      const tokenAccountAddress = await this.getTokenAccountAddress(walletAddress);
      const accountInfo = await this.connection.getAccountInfo(tokenAccountAddress);
      return accountInfo !== null;
    } catch (error) {
      console.error('Error checking token account existence:', error);
      return false;
    }
  }

  // Get transaction history for a wallet
  async getTransactionHistory(walletAddress, limit = 10) {
    try {
      const publicKey = new PublicKey(walletAddress);
      
      const signatures = await this.connection.getSignaturesForAddress(
        publicKey,
        { limit }
      );

      const transactions = [];
      
      for (const signatureInfo of signatures) {
        try {
          const transaction = await this.connection.getTransaction(
            signatureInfo.signature,
            {
              maxSupportedTransactionVersion: 0
            }
          );

          if (transaction) {
            transactions.push({
              signature: signatureInfo.signature,
              slot: signatureInfo.slot,
              timestamp: signatureInfo.blockTime ? new Date(signatureInfo.blockTime * 1000) : null,
              status: signatureInfo.err ? 'failed' : 'success',
              fee: transaction.meta?.fee || 0,
              error: signatureInfo.err
            });
          }
        } catch (txError) {
          console.warn('Failed to fetch transaction details:', txError);
          // Add basic info even if we can't get full details
          transactions.push({
            signature: signatureInfo.signature,
            slot: signatureInfo.slot,
            timestamp: signatureInfo.blockTime ? new Date(signatureInfo.blockTime * 1000) : null,
            status: signatureInfo.err ? 'failed' : 'success',
            fee: 0,
            error: signatureInfo.err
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

  // Format token amount for display
  formatTokenAmount(lamports, decimals = this.decimals) {
    const tokens = Number(lamports) / Math.pow(10, decimals);
    return tokens.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals
    });
  }

  // Convert human-readable amount to lamports
  toTokenLamports(amount, decimals = this.decimals) {
    return Math.floor(Number(amount) * Math.pow(10, decimals));
  }

  // Get network info
  getNetworkInfo() {
    return {
      network: process.env.REACT_APP_SOLANA_NETWORK || 'devnet',
      rpcUrl: this.connection.rpcEndpoint,
      tokenMint: this.tokenMint?.toBase58() || 'Not configured',
      decimals: this.decimals
    };
  }

  // Get current slot
  async getCurrentSlot() {
    try {
      return await this.connection.getSlot();
    } catch (error) {
      console.error('Error getting current slot:', error);
      return 0;
    }
  }

  // Get block time for a slot
  async getBlockTime(slot) {
    try {
      const blockTime = await this.connection.getBlockTime(slot);
      return blockTime ? new Date(blockTime * 1000) : null;
    } catch (error) {
      console.error('Error getting block time:', error);
      return null;
    }
  }

  // Check if wallet has enough SOL for transaction fees
  async hasEnoughSolForFees(walletAddress, estimatedFee = 0.001) {
    try {
      const solBalance = await this.getSolBalance(walletAddress);
      return solBalance >= estimatedFee;
    } catch (error) {
      console.error('Error checking SOL balance for fees:', error);
      return false;
    }
  }

  // Get recent blockhash
  async getRecentBlockhash() {
    try {
      const { blockhash } = await this.connection.getLatestBlockhash();
      return blockhash;
    } catch (error) {
      console.error('Error getting recent blockhash:', error);
      throw error;
    }
  }

  // Confirm transaction
  async confirmTransaction(signature, commitment = 'confirmed') {
    try {
      const result = await this.connection.confirmTransaction(signature, commitment);
      return result;
    } catch (error) {
      console.error('Error confirming transaction:', error);
      throw error;
    }
  }

  // Get transaction status
  async getTransactionStatus(signature) {
    try {
      const status = await this.connection.getSignatureStatus(signature);
      return status;
    } catch (error) {
      console.error('Error getting transaction status:', error);
      return null;
    }
  }

  // Wait for transaction confirmation
  async waitForConfirmation(signature, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Transaction confirmation timeout'));
      }, timeout);

      const checkStatus = async () => {
        try {
          const status = await this.getTransactionStatus(signature);
          
          if (status?.value?.confirmationStatus === 'confirmed' || 
              status?.value?.confirmationStatus === 'finalized') {
            clearTimeout(timeoutId);
            resolve(status.value);
          } else if (status?.value?.err) {
            clearTimeout(timeoutId);
            reject(new Error(`Transaction failed: ${JSON.stringify(status.value.err)}`));
          } else {
            // Still pending, check again
            setTimeout(checkStatus, 1000);
          }
        } catch (error) {
          clearTimeout(timeoutId);
          reject(error);
        }
      };

      checkStatus();
    });
  }

  // Get connection health
  async getConnectionHealth() {
    try {
      const health = await this.connection.getHealth();
      return health === 'ok';
    } catch (error) {
      console.error('Error checking connection health:', error);
      return false;
    }
  }

  // Get cluster nodes
  async getClusterNodes() {
    try {
      const nodes = await this.connection.getClusterNodes();
      return nodes;
    } catch (error) {
      console.error('Error getting cluster nodes:', error);
      return [];
    }
  }
}

export default new SolanaService();
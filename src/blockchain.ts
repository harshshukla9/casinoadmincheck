import { ethers } from 'ethers';
import { config } from './config';
import { logger, logTransaction } from './logger';
import type { Withdrawal } from './types';

/**
 * Blockchain service for handling Web3 transactions
 */
class BlockchainService {
  private provider: ethers.JsonRpcProvider;
  private wallet: ethers.Wallet;
  private nonce: number | null = null;
  private dailyWithdrawnAmount: number = 0;
  private dailyResetTime: Date;

  constructor() {
    // Don't pass chainId to provider - let it auto-detect to avoid network mismatch errors
    this.provider = new ethers.JsonRpcProvider(config.rpcUrl);
    this.wallet = new ethers.Wallet(config.privateKey, this.provider);
    this.dailyResetTime = this.getNextDayStart();
    
    logger.info('Blockchain service initialized', {
      walletAddress: this.wallet.address,
      configuredChainId: config.chainId,
      rpcUrl: config.rpcUrl.substring(0, 30) + '...', // Log partial URL for security
    });
  }

  /**
   * Get the start of the next day for daily limit reset
   */
  private getNextDayStart(): Date {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    return tomorrow;
  }

  /**
   * Reset daily withdrawal limits if needed
   */
  private checkAndResetDailyLimits(): void {
    const now = new Date();
    if (now >= this.dailyResetTime) {
      logger.info('Resetting daily withdrawal limits', {
        previousAmount: this.dailyWithdrawnAmount,
        resetTime: this.dailyResetTime,
      });
      this.dailyWithdrawnAmount = 0;
      this.dailyResetTime = this.getNextDayStart();
    }
  }

  /**
   * Get wallet balance in native token
   */
  async getBalance(): Promise<string> {
    try {
      const balance = await this.provider.getBalance(this.wallet.address);
      return ethers.formatEther(balance);
    } catch (error) {
      logger.error('Failed to get wallet balance:', error);
      throw error;
    }
  }

  /**
   * Get current gas price with buffer
   */
  private async getGasPrice(): Promise<bigint> {
    try {
      const feeData = await this.provider.getFeeData();
      
      if (feeData.gasPrice) {
        // Add 10% buffer to ensure transaction goes through
        const bufferedPrice = (feeData.gasPrice * BigInt(110)) / BigInt(100);
        return bufferedPrice;
      }

      // Fallback to a reasonable default (20 gwei)
      return ethers.parseUnits('20', 'gwei');
    } catch (error) {
      logger.warn('Failed to get gas price, using default:', error);
      return ethers.parseUnits('20', 'gwei');
    }
  }

  /**
   * Get and increment nonce for transaction sequencing
   */
  private async getNonce(): Promise<number> {
    if (this.nonce === null) {
      this.nonce = await this.provider.getTransactionCount(this.wallet.address);
    }
    return this.nonce++;
  }

  /**
   * Validate withdrawal request before processing
   */
  private async validateWithdrawal(withdrawal: Withdrawal): Promise<void> {
    // Check daily limit
    this.checkAndResetDailyLimits();
    
    if (this.dailyWithdrawnAmount + withdrawal.amount > config.maxDailyWithdrawals) {
      throw new Error(
        `Daily withdrawal limit exceeded: ${this.dailyWithdrawnAmount} + ${withdrawal.amount} > ${config.maxDailyWithdrawals}`
      );
    }

    // Check single withdrawal limit
    if (withdrawal.amount > config.maxSingleWithdrawal) {
      throw new Error(
        `Amount exceeds maximum single withdrawal: ${withdrawal.amount} > ${config.maxSingleWithdrawal}`
      );
    }

    // Validate address
    if (!ethers.isAddress(withdrawal.walletAddress)) {
      throw new Error(`Invalid wallet address: ${withdrawal.walletAddress}`);
    }

    // Check balance
    const balance = await this.getBalance();
    const balanceFloat = parseFloat(balance);
    
    if (balanceFloat < withdrawal.amount) {
      throw new Error(
        `Insufficient balance: ${balance} < ${withdrawal.amount}`
      );
    }

    // Check if we have enough for gas too
    const estimatedGasCost = 0.001; // Rough estimate
    if (balanceFloat < withdrawal.amount + estimatedGasCost) {
      logger.warn('Balance is close to withdrawal amount, may not have enough for gas');
    }
  }

  /**
   * Send a withdrawal transaction to the blockchain
   */
  async sendWithdrawal(withdrawal: Withdrawal): Promise<string> {
    logTransaction(withdrawal.id, 'initiated', {
      to: withdrawal.walletAddress,
      amount: withdrawal.amount,
      user: withdrawal.username,
      fid: withdrawal.fid,
    });

    try {
      // Validate withdrawal
      await this.validateWithdrawal(withdrawal);

      // Get current gas price
      const gasPrice = await this.getGasPrice();
      
      // Get nonce
      const nonce = await this.getNonce();

      logger.info(`Processing withdrawal ${withdrawal.id}`, {
        to: withdrawal.walletAddress,
        amount: withdrawal.amount,
        user: withdrawal.username,
        nonce,
        gasPrice: ethers.formatUnits(gasPrice, 'gwei') + ' gwei',
      });

      // Create and send transaction
      const tx = await this.wallet.sendTransaction({
        to: withdrawal.walletAddress,
        value: ethers.parseEther(withdrawal.amount.toString()),
        gasLimit: config.gasLimit,
        gasPrice,
        nonce,
      });

      logger.info(`Transaction sent: ${tx.hash}`, {
        withdrawalId: withdrawal.id,
        nonce: tx.nonce,
      });

      // Wait for confirmation
      const receipt = await tx.wait();

      if (!receipt) {
        throw new Error('Transaction receipt is null');
      }

      if (receipt.status === 0) {
        throw new Error('Transaction reverted on-chain');
      }

      // Update daily withdrawn amount
      this.dailyWithdrawnAmount += withdrawal.amount;

      logTransaction(withdrawal.id, 'completed', {
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: receipt.gasPrice?.toString(),
        confirmations: receipt.confirmations,
      });

      logger.info(`✅ Transaction confirmed: ${tx.hash}`, {
        withdrawalId: withdrawal.id,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
      });

      return tx.hash;
    } catch (error) {
      // Reset nonce on failure to retry with correct nonce
      this.nonce = null;

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      logTransaction(withdrawal.id, 'failed', {
        error: errorMessage,
        to: withdrawal.walletAddress,
        amount: withdrawal.amount,
      });

      logger.error(`❌ Transaction failed for withdrawal ${withdrawal.id}:`, error);
      throw error;
    }
  }

  /**
   * Verify a transaction on the blockchain
   */
  async verifyTransaction(txHash: string): Promise<boolean> {
    try {
      const receipt = await this.provider.getTransactionReceipt(txHash);
      
      if (!receipt) {
        logger.warn(`Transaction not found: ${txHash}`);
        return false;
      }

      const isSuccess = receipt.status === 1;
      
      logger.debug(`Transaction verification: ${txHash}`, {
        status: isSuccess ? 'success' : 'failed',
        blockNumber: receipt.blockNumber,
        confirmations: receipt.confirmations,
      });

      return isSuccess;
    } catch (error) {
      logger.error(`Failed to verify transaction ${txHash}:`, error);
      return false;
    }
  }

  /**
   * Get network information
   */
  async getNetworkInfo(): Promise<{
    chainId: bigint;
    blockNumber: number;
    gasPrice: string;
  }> {
    const [network, blockNumber, feeData] = await Promise.all([
      this.provider.getNetwork(),
      this.provider.getBlockNumber(),
      this.provider.getFeeData(),
    ]);

    return {
      chainId: network.chainId,
      blockNumber,
      gasPrice: feeData.gasPrice 
        ? ethers.formatUnits(feeData.gasPrice, 'gwei') + ' gwei'
        : 'unknown',
    };
  }

  /**
   * Reset nonce cache (useful after errors)
   */
  resetNonce(): void {
    this.nonce = null;
    logger.debug('Nonce cache reset');
  }
}

export const blockchain = new BlockchainService();


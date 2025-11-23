import dotenv from 'dotenv';
import type { Config } from './types';

// Load environment variables
dotenv.config();

export const config: Config = {
  // Game backend API
  gameApiUrl: process.env.GAME_API_URL || '',
  adminApiKey: process.env.ADMIN_API_KEY || '',
  
  // Blockchain
  rpcUrl: process.env.RPC_URL || '',
  privateKey: process.env.PRIVATE_KEY || '',
  chainId: parseInt(process.env.CHAIN_ID || '1'),
  
  // Processing settings
  batchSize: parseInt(process.env.BATCH_SIZE || '10'),
  gasLimit: BigInt(process.env.GAS_LIMIT || '21000'),
  maxRetries: parseInt(process.env.MAX_RETRIES || '3'),
  
  // Safety limits
  maxDailyWithdrawals: parseFloat(process.env.MAX_DAILY_WITHDRAWALS || '1000'),
  maxSingleWithdrawal: parseFloat(process.env.MAX_SINGLE_WITHDRAWAL || '100'),
};

/**
 * Validate required configuration values
 */
export function validateConfig(): void {
  const errors: string[] = [];

  if (!config.adminApiKey) {
    errors.push('ADMIN_API_KEY is required');
  }

  if (!config.privateKey) {
    errors.push('PRIVATE_KEY is required');
  }

  if (!config.rpcUrl) {
    errors.push('RPC_URL is required');
  }

  if (!config.gameApiUrl) {
    errors.push('GAME_API_URL is required');
  }

  if (!config.privateKey.startsWith('0x')) {
    errors.push('PRIVATE_KEY must start with 0x');
  }

  if (config.privateKey.length !== 66) {
    errors.push('PRIVATE_KEY must be 66 characters (including 0x prefix)');
  }

  if (config.batchSize < 1 || config.batchSize > 100) {
    errors.push('BATCH_SIZE must be between 1 and 100');
  }

  if (config.maxSingleWithdrawal <= 0) {
    errors.push('MAX_SINGLE_WITHDRAWAL must be greater than 0');
  }

  if (config.maxDailyWithdrawals <= 0) {
    errors.push('MAX_DAILY_WITHDRAWALS must be greater than 0');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}


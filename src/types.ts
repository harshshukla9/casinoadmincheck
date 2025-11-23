/**
 * Type definitions for the withdrawal processor
 */

export interface Withdrawal {
  id: string;
  walletAddress: string;
  amount: number;
  status: string;
  requestedAt: string;
  fid?: number;
  username?: string;
}

export interface UpdateResult {
  withdrawalId: string;
  status: 'completed' | 'rejected';
  transactionHash?: string;
  rejectionReason?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface WithdrawalsResponse {
  count: number;
  withdrawals: Withdrawal[];
}

export interface BatchUpdateResponse {
  summary: {
    total: number;
    successful: number;
    failed: number;
  };
  results: {
    successful: UpdateResult[];
    failed: Array<{
      withdrawalId: string;
      error: string;
    }>;
  };
}

export interface ProcessingStats {
  totalProcessed: number;
  successful: number;
  failed: number;
  totalAmount: number;
  startTime: Date;
  endTime: Date;
  errors: Array<{
    withdrawalId: string;
    error: string;
  }>;
}

export interface Config {
  gameApiUrl: string;
  adminApiKey: string;
  rpcUrl: string;
  privateKey: string;
  chainId: number;
  batchSize: number;
  gasLimit: bigint;
  maxRetries: number;
  maxDailyWithdrawals: number;
  maxSingleWithdrawal: number;
}


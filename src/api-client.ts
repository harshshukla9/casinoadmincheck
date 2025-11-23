import { config } from './config';
import { logger } from './logger';
import type { 
  Withdrawal, 
  UpdateResult, 
  WithdrawalsResponse, 
  BatchUpdateResponse 
} from './types';

/**
 * API Client for communicating with the game backend
 */
class ApiClient {
  private baseUrl: string;
  private apiKey: string;
  private timeout: number;

  constructor() {
    this.baseUrl = config.gameApiUrl.replace(/\/$/, ''); // Remove trailing slash
    this.apiKey = config.adminApiKey;
    this.timeout = 30000; // 30 second timeout
  }

  /**
   * Get request headers with authentication
   */
  private getHeaders(): Record<string, string> {
    return {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'User-Agent': 'DragonTower-Admin-Processor/1.0',
    };
  }

  /**
   * Make HTTP request with timeout and error handling
   */
  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const url = `${this.baseUrl}${endpoint}`;
      logger.debug(`API Request: ${options.method || 'GET'} ${url}`);

      const response = await fetch(url, {
        ...options,
        headers: this.getHeaders(),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(
          `API error: ${response.status} ${response.statusText}. ${errorText}`
        );
      }

      const data = await response.json() as T;
      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error(`Request timeout after ${this.timeout}ms`);
        }
        throw error;
      }

      throw new Error('Unknown error occurred during API request');
    }
  }

  /**
   * Fetch pending withdrawals from the game backend
   */
  async fetchPendingWithdrawals(): Promise<Withdrawal[]> {
    try {
      logger.info('Fetching pending withdrawals...');

      const data = await this.makeRequest<WithdrawalsResponse>(
        `/api/admin/withdrawals?status=pending&limit=${config.batchSize}`
      );

      logger.info(`Fetched ${data.count} pending withdrawals`, {
        count: data.count,
        batchSize: config.batchSize,
      });

      return data.withdrawals;
    } catch (error) {
      logger.error('Failed to fetch withdrawals:', error);
      throw error;
    }
  }

  /**
   * Update multiple withdrawal records with their results
   */
  async updateWithdrawals(updates: UpdateResult[]): Promise<void> {
    if (updates.length === 0) {
      logger.warn('No updates to send');
      return;
    }

    try {
      logger.info(`Sending ${updates.length} withdrawal updates...`);

      const data = await this.makeRequest<BatchUpdateResponse>(
        '/api/admin/withdrawals/batch',
        {
          method: 'POST',
          body: JSON.stringify({ updates }),
        }
      );

      logger.info('Batch update complete', {
        total: data.summary.total,
        successful: data.summary.successful,
        failed: data.summary.failed,
      });

      if (data.results.failed.length > 0) {
        logger.warn('Some updates failed:', {
          failures: data.results.failed,
        });
      }
    } catch (error) {
      logger.error('Failed to update withdrawals:', error);
      throw error;
    }
  }

  /**
   * Health check to verify API connectivity
   */
  async healthCheck(): Promise<boolean> {
    try {
      logger.debug('Performing API health check...');
      
      await this.makeRequest('/api/health', {
        method: 'GET',
      });

      logger.debug('API health check passed');
      return true;
    } catch (error) {
      logger.error('API health check failed:', error);
      return false;
    }
  }

  /**
   * Retry a failed operation with exponential backoff
   */
  async retryWithBackoff<T>(
    operation: () => Promise<T>,
    maxRetries: number = config.maxRetries,
    operationName: string = 'operation'
  ): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        if (attempt < maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
          logger.warn(
            `${operationName} failed (attempt ${attempt}/${maxRetries}), retrying in ${delay}ms...`,
            { error: lastError.message }
          );
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw new Error(
      `${operationName} failed after ${maxRetries} attempts: ${lastError?.message}`
    );
  }
}

export const apiClient = new ApiClient();


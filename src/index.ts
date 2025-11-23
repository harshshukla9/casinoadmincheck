import { apiClient } from './api-client';
import { blockchain } from './blockchain';
import { validateConfig } from './config';
import { logger, logSummary } from './logger';
import type { UpdateResult, ProcessingStats } from './types';
import * as readline from 'readline';

/**
 * Ask user for confirmation
 */
function askConfirmation(question: string): Promise<boolean> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      const normalized = answer.trim().toLowerCase();
      resolve(normalized === 'y' || normalized === 'yes');
    });
  });
}

/**
 * Main withdrawal processing function
 */
async function processWithdrawals(): Promise<ProcessingStats> {
  const startTime = new Date();
  const stats: ProcessingStats = {
    totalProcessed: 0,
    successful: 0,
    failed: 0,
    totalAmount: 0,
    startTime,
    endTime: new Date(),
    errors: [],
  };

  logger.info('='.repeat(60));
  logger.info('🚀 Starting withdrawal processor...');
  logger.info('='.repeat(60));

  try {
    // Validate configuration
    validateConfig();
    logger.info('✓ Configuration validated');

    // Check blockchain connection and wallet balance
    const [balance, networkInfo] = await Promise.all([
      blockchain.getBalance(),
      blockchain.getNetworkInfo(),
    ]);

    logger.info('✓ Blockchain connection established', {
      balance: `${balance} ETH`,
      chainId: networkInfo.chainId.toString(),
      blockNumber: networkInfo.blockNumber,
      gasPrice: networkInfo.gasPrice,
    });

    if (parseFloat(balance) < 0.1) {
      logger.warn('⚠️  Low wallet balance! Please top up soon.', {
        currentBalance: balance,
      });
    }

    // Perform API health check
    const apiHealthy = await apiClient.healthCheck();
    if (!apiHealthy) {
      throw new Error('API health check failed');
    }
    logger.info('✓ API connection verified');

    // Fetch pending withdrawals
    logger.info('-'.repeat(60));
    const withdrawals = await apiClient.fetchPendingWithdrawals();

    if (withdrawals.length === 0) {
      logger.info('ℹ️  No pending withdrawals to process');
      stats.endTime = new Date();
      return stats;
    }

    logger.info(`📋 Found ${withdrawals.length} pending withdrawal(s)`);
    logger.info('-'.repeat(60));

    // Calculate total amount to be processed
    const totalAmount = withdrawals.reduce((sum, w) => sum + w.amount, 0);
    const estimatedGas = 0.001 * withdrawals.length; // Rough estimate
    const totalRequired = totalAmount + estimatedGas;

    // Display balance information
    console.log('');
    console.log('💰 BALANCE CHECK');
    console.log('='.repeat(60));
    console.log(`Current Balance:        ${parseFloat(balance).toFixed(6)} MON`);
    console.log(`Total Withdrawals:      ${totalAmount.toFixed(6)} MON (${withdrawals.length} withdrawal${withdrawals.length > 1 ? 's' : ''})`);
    console.log(`Estimated Gas:          ${estimatedGas.toFixed(6)} MON`);
    console.log(`Total Required:         ${totalRequired.toFixed(6)} MON`);
    console.log('='.repeat(60));

    const availableBalance = parseFloat(balance);
    const remainingBalance = availableBalance - totalRequired;

    if (availableBalance < totalRequired) {
      console.log('❌ INSUFFICIENT BALANCE!');
      console.log(`   You need ${(totalRequired - availableBalance).toFixed(6)} MON more`);
      console.log('');
      throw new Error('Insufficient balance to process all withdrawals');
    }

    console.log(`✅ Sufficient balance available`);
    console.log(`   Remaining after processing: ${remainingBalance.toFixed(6)} MON`);
    console.log('');

    // Ask for confirmation (unless AUTO_CONFIRM is set)
    const autoConfirm = process.env.AUTO_CONFIRM === 'true';
    
    if (autoConfirm) {
      logger.info('⚡ AUTO_CONFIRM enabled - proceeding automatically');
      console.log('⚡ AUTO_CONFIRM enabled - proceeding automatically');
    } else {
      const confirmed = await askConfirmation('Do you want to proceed with these withdrawals? (y/n): ');

      if (!confirmed) {
        logger.info('❌ User cancelled the operation');
        console.log('');
        console.log('Operation cancelled by user.');
        stats.endTime = new Date();
        return stats;
      }

      console.log('');
      logger.info('✅ User confirmed. Starting withdrawal processing...');
    }
    
    logger.info(`Total amount to process: ${totalAmount.toFixed(6)} MON`);

    // Process each withdrawal
    const results: UpdateResult[] = [];

    for (let i = 0; i < withdrawals.length; i++) {
      const withdrawal = withdrawals[i];
      const progress = `[${i + 1}/${withdrawals.length}]`;

      logger.info('-'.repeat(60));
      logger.info(`${progress} Processing withdrawal ${withdrawal.id}`, {
        user: withdrawal.username || 'Unknown',
        fid: withdrawal.fid || 'N/A',
        amount: withdrawal.amount,
        address: withdrawal.walletAddress,
      });

      try {
        // Send blockchain transaction
        const txHash = await blockchain.sendWithdrawal(withdrawal);

        results.push({
          withdrawalId: withdrawal.id,
          status: 'completed',
          transactionHash: txHash,
        });

        stats.successful++;
        stats.totalAmount += withdrawal.amount;

        logger.info(`${progress} ✅ Withdrawal ${withdrawal.id} COMPLETED`, {
          txHash,
          amount: withdrawal.amount,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';

        results.push({
          withdrawalId: withdrawal.id,
          status: 'rejected',
          rejectionReason: errorMessage,
        });

        stats.failed++;
        stats.errors.push({
          withdrawalId: withdrawal.id,
          error: errorMessage,
        });

        logger.error(`${progress} ❌ Withdrawal ${withdrawal.id} FAILED`, {
          error: errorMessage,
          amount: withdrawal.amount,
        });
      }

      stats.totalProcessed++;

      // Add a small delay between transactions to avoid rate limiting
      if (i < withdrawals.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    logger.info('-'.repeat(60));
    logger.info('📡 Updating database with results...');

    // Update database with results
    await apiClient.retryWithBackoff(
      () => apiClient.updateWithdrawals(results),
      3,
      'Database update'
    );

    logger.info('✓ Database updated successfully');

  } catch (error) {
    logger.error('💥 Fatal error during processing:', error);
    throw error;
  } finally {
    stats.endTime = new Date();

    // Log summary
    const duration = stats.endTime.getTime() - stats.startTime.getTime();
    logger.info('='.repeat(60));
    logger.info('📊 PROCESSING SUMMARY');
    logger.info('='.repeat(60));
    
    logSummary(stats.successful, stats.failed, stats.totalProcessed, duration);

    if (stats.totalAmount > 0) {
      logger.info(`💰 Total amount processed: ${stats.totalAmount.toFixed(6)} ETH`);
    }

    if (stats.errors.length > 0) {
      logger.warn(`⚠️  ${stats.errors.length} error(s) occurred:`, {
        errors: stats.errors,
      });
    }

    logger.info('='.repeat(60));
    logger.info('✨ Processing complete!');
    logger.info('='.repeat(60));
  }

  return stats;
}

/**
 * Main entry point
 */
async function main() {
  try {
    const stats = await processWithdrawals();

    // Exit with appropriate status code
    process.exit(stats.failed === 0 ? 0 : 1);
  } catch (error) {
    logger.error('💥 Fatal error:', error);
    process.exit(1);
  }
}

// Handle uncaught errors
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', { promise, reason });
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

// Run the processor
main();


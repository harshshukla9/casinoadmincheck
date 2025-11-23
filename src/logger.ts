import winston from 'winston';
import path from 'path';
import fs from 'fs';

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss'
    }),
    winston.format.errors({ stack: true }),
    winston.format.metadata({ fillExcept: ['message', 'level', 'timestamp', 'label'] })
  ),
  defaultMeta: { service: 'withdrawal-processor' },
  transports: [
    // Console output - colored and human-readable
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, metadata }) => {
          let log = `${timestamp} [${level}]: ${message}`;
          
          if (metadata && Object.keys(metadata).length > 0) {
            log += `\n  ${JSON.stringify(metadata, null, 2)}`;
          }
          
          return log;
        })
      ),
    }),
    
    // Error log file - JSON format
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      format: winston.format.combine(
        winston.format.json()
      ),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // Combined log file - JSON format
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      format: winston.format.combine(
        winston.format.json()
      ),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    
    // Transaction log - separate file for audit trail
    new winston.transports.File({
      filename: path.join(logsDir, 'transactions.log'),
      format: winston.format.combine(
        winston.format.json()
      ),
      maxsize: 10485760, // 10MB
      maxFiles: 10,
    }),
  ],
});

/**
 * Log a transaction with full details for audit trail
 */
export function logTransaction(
  withdrawalId: string,
  action: 'initiated' | 'completed' | 'failed',
  details: Record<string, any>
): void {
  logger.info(`Transaction ${action}`, {
    withdrawalId,
    action,
    timestamp: new Date().toISOString(),
    ...details,
  });
}

/**
 * Log processing summary
 */
export function logSummary(
  successful: number,
  failed: number,
  total: number,
  duration: number
): void {
  logger.info('Processing Summary', {
    successful,
    failed,
    total,
    successRate: total > 0 ? ((successful / total) * 100).toFixed(2) + '%' : 'N/A',
    durationMs: duration,
    durationSeconds: (duration / 1000).toFixed(2),
  });
}


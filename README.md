# Dragon Tower Admin Withdrawal Processor

A production-ready, automated withdrawal processor for the Dragon Tower game. This standalone service handles pending withdrawals by processing blockchain transactions and updating the game backend.

## 🎯 Features

- ✅ **Automated Processing**: Fetch pending withdrawals and process them automatically
- 🔐 **Security First**: Isolated credentials, daily limits, and transaction validation
- 🔄 **Retry Logic**: Automatic retry with exponential backoff for failed operations
- 📊 **Comprehensive Logging**: Detailed logs with transaction audit trail
- ⚡ **Production Ready**: Error handling, health checks, and graceful shutdown
- 🛡️ **Safety Limits**: Maximum daily and single withdrawal limits
- 🌐 **Multi-Chain Support**: Works with any EVM-compatible blockchain

## 📋 Prerequisites

- Node.js >= 18.0.0
- npm or yarn
- A wallet with native tokens for gas fees
- Admin API key from your Dragon Tower backend
- RPC endpoint for your target blockchain

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `env.example` to `.env` and fill in your credentials:

```bash
cp env.example .env
```

Edit `.env` with your actual values:

```env
# Game Backend
GAME_API_URL=https://your-game-domain.com
ADMIN_API_KEY=your-actual-admin-key

# Blockchain
RPC_URL=https://your-rpc-url.com
PRIVATE_KEY=0xyour-private-key-here
CHAIN_ID=41454

# Processing Settings
BATCH_SIZE=10
GAS_LIMIT=21000
MAX_RETRIES=3

# Safety Limits
MAX_DAILY_WITHDRAWALS=1000
MAX_SINGLE_WITHDRAWAL=100

# Logging
LOG_LEVEL=info
```

⚠️ **CRITICAL**: Never commit your `.env` file! It contains sensitive credentials.

### 3. Run the Processor

```bash
# Development mode (with TypeScript)
npm start

# Build for production
npm run build

# Run production build
npm run prod
```

## 📁 Project Structure

```
dragon-tower-admin/
├── src/
│   ├── index.ts           # Main entry point
│   ├── api-client.ts      # API communication with game backend
│   ├── blockchain.ts      # Web3 transaction handling
│   ├── config.ts          # Configuration and validation
│   ├── logger.ts          # Logging utility
│   └── types.ts           # TypeScript type definitions
├── logs/                  # Log files (auto-created)
│   ├── combined.log       # All logs
│   ├── error.log          # Error logs only
│   └── transactions.log   # Transaction audit trail
├── package.json           # Dependencies and scripts
├── tsconfig.json          # TypeScript configuration
├── .gitignore             # Git ignore rules
├── env.example            # Environment template
└── README.md              # This file
```

## 🔧 Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `GAME_API_URL` | Your game backend URL | Required |
| `ADMIN_API_KEY` | Admin authentication key | Required |
| `RPC_URL` | Blockchain RPC endpoint | Required |
| `PRIVATE_KEY` | Wallet private key (with 0x) | Required |
| `CHAIN_ID` | Blockchain network ID | 1 |
| `BATCH_SIZE` | Max withdrawals per run | 10 |
| `GAS_LIMIT` | Gas limit per transaction | 21000 |
| `MAX_RETRIES` | Retry attempts for failures | 3 |
| `MAX_DAILY_WITHDRAWALS` | Daily withdrawal limit (ETH) | 1000 |
| `MAX_SINGLE_WITHDRAWAL` | Single withdrawal limit (ETH) | 100 |
| `LOG_LEVEL` | Logging level | info |

## 📅 Scheduling

### Using Cron

Add to your crontab (`crontab -e`):

```bash
# Every 5 minutes
*/5 * * * * cd /path/to/dragon-tower-admin && npm start >> logs/cron.log 2>&1

# Every hour
0 * * * * cd /path/to/dragon-tower-admin && npm start >> logs/cron.log 2>&1

# Every 30 minutes during business hours (9 AM - 6 PM)
*/30 9-18 * * * cd /path/to/dragon-tower-admin && npm start >> logs/cron.log 2>&1
```

### Using PM2 (Recommended)

```bash
# Install PM2 globally
npm install -g pm2

# Start with cron
pm2 start src/index.ts \
  --name withdrawal-processor \
  --interpreter ts-node \
  --cron "*/5 * * * *" \
  --no-autorestart

# Monitor
pm2 logs withdrawal-processor

# List processes
pm2 list

# Stop
pm2 stop withdrawal-processor

# Remove
pm2 delete withdrawal-processor
```

### Using systemd (Linux)

Create `/etc/systemd/system/withdrawal-processor.timer`:

```ini
[Unit]
Description=Run withdrawal processor every 5 minutes

[Timer]
OnBootSec=5min
OnUnitActiveSec=5min
Unit=withdrawal-processor.service

[Install]
WantedBy=timers.target
```

Create `/etc/systemd/system/withdrawal-processor.service`:

```ini
[Unit]
Description=Dragon Tower Withdrawal Processor

[Service]
Type=oneshot
WorkingDirectory=/path/to/dragon-tower-admin
ExecStart=/usr/bin/npm start
User=youruser
```

Enable and start:

```bash
sudo systemctl enable withdrawal-processor.timer
sudo systemctl start withdrawal-processor.timer
sudo systemctl status withdrawal-processor.timer
```

## 📊 Monitoring

### Log Files

- `logs/combined.log` - All activity
- `logs/error.log` - Errors only
- `logs/transactions.log` - Transaction audit trail

### Key Metrics to Track

- ✅ Success rate (completed vs. failed)
- 💰 Total amount processed
- ⏱️ Processing time
- 💵 Gas costs
- 🔋 Wallet balance
- ❌ Error frequency and types

### Example Log Output

```
2025-01-15 14:32:10 [info]: 🚀 Starting withdrawal processor...
2025-01-15 14:32:11 [info]: ✓ Configuration validated
2025-01-15 14:32:12 [info]: ✓ Blockchain connection established
  {
    "balance": "5.234567 ETH",
    "chainId": "41454",
    "blockNumber": 1234567
  }
2025-01-15 14:32:13 [info]: ✓ API connection verified
2025-01-15 14:32:14 [info]: 📋 Found 3 pending withdrawal(s)
2025-01-15 14:32:15 [info]: [1/3] Processing withdrawal abc123...
2025-01-15 14:32:20 [info]: [1/3] ✅ Withdrawal abc123 COMPLETED
  {
    "txHash": "0x1234567890abcdef..."
  }
```

## 🔒 Security Best Practices

### Wallet Security

- [ ] Use a **dedicated hot wallet** with limited funds
- [ ] Never store private keys in code or version control
- [ ] Rotate private keys periodically
- [ ] Monitor wallet activity regularly
- [ ] Consider multi-sig for large amounts

### API Security

- [ ] Use strong, random API keys (32+ characters)
- [ ] Rotate API keys regularly
- [ ] Enable HTTPS for all API calls
- [ ] Implement IP whitelisting if possible
- [ ] Rate limit API endpoints

### Operational Security

- [ ] Run on a secure, isolated server
- [ ] Keep dependencies updated (`npm audit`)
- [ ] Monitor logs for suspicious activity
- [ ] Set up alerts for failures
- [ ] Test on testnet before mainnet
- [ ] Start with small withdrawal limits
- [ ] Implement 2FA for server access

## 🧪 Testing

### Before Production

1. **Test on Testnet**
   ```bash
   # Use testnet RPC and testnet tokens
   RPC_URL=https://testnet-rpc.example.com
   CHAIN_ID=<testnet-chain-id>
   ```

2. **Verify Configuration**
   ```bash
   npm run typecheck
   ```

3. **Test Small Amounts**
   ```bash
   MAX_SINGLE_WITHDRAWAL=0.01
   ```

4. **Monitor for 24 Hours**
   - Check all transactions on block explorer
   - Verify database updates
   - Review logs for errors

### Manual Testing

```bash
# Run once manually
npm start

# Check logs
tail -f logs/combined.log

# Verify transactions on block explorer
```

## 🚨 Troubleshooting

### Common Issues

**"PRIVATE_KEY is required"**
- Ensure `.env` file exists and contains `PRIVATE_KEY=0x...`
- Private key must start with `0x` and be 66 characters

**"Insufficient balance"**
- Top up your wallet with native tokens
- Check wallet address matches private key

**"API error: 401 Unauthorized"**
- Verify `ADMIN_API_KEY` is correct
- Check API key hasn't expired

**"Transaction reverted"**
- Check recipient address is valid
- Ensure wallet has enough gas
- Verify network is operational

**"Nonce too low"**
- Nonce cache will auto-reset on errors
- Wait a few seconds and retry

### Debug Mode

Enable verbose logging:

```bash
LOG_LEVEL=debug npm start
```

## 📈 Scaling Considerations

### High Volume

- Increase `BATCH_SIZE` (max 100)
- Run multiple instances with different API keys
- Use dedicated RPC endpoint (Alchemy, Infura, etc.)
- Consider using a queue system (Bull, RabbitMQ)

### Multi-Chain Support

Create separate instances for each chain:

```bash
# Ethereum
CHAIN_ID=1 RPC_URL=https://eth-rpc.com npm start

# Monad
CHAIN_ID=41454 RPC_URL=https://monad-rpc.com npm start
```

## 🤝 Integration with Game Backend

Your game backend needs these endpoints:

1. **GET `/api/admin/withdrawals`**
   - Query params: `status=pending&limit=10`
   - Returns: `{ count: number, withdrawals: Withdrawal[] }`

2. **POST `/api/admin/withdrawals/batch`**
   - Body: `{ updates: UpdateResult[] }`
   - Returns: `{ summary, results }`

3. **GET `/api/health`** (optional)
   - Returns: `{ status: "ok" }`

See the game backend documentation for implementation details.

## 📝 License

MIT

## 🙋 Support

For issues or questions:
1. Check logs in `logs/` directory
2. Review this README
3. Check game backend documentation
4. Contact your system administrator

---

**⚠️ IMPORTANT REMINDERS:**

- Never commit `.env` file
- Always test on testnet first
- Monitor wallet balance regularly
- Keep dependencies updated
- Review logs daily
- Start with conservative limits

**Made with ❤️ for Dragon Tower**

